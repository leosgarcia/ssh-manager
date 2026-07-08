use std::process::Command;
use std::path::{Path, PathBuf};
use std::fs::{self, OpenOptions};
use std::io::{Read, Write};
use std::net::TcpStream;
use std::time::Duration;
use ssh2::Session;

pub fn list_ssh_keys() -> Result<Vec<crate::models::SshKey>, String> {
    let ssh_dir = dirs::home_dir().ok_or("Home dir not found")?.join(".ssh");
    if !ssh_dir.exists() {
        return Ok(Vec::new());
    }

    let mut keys = Vec::new();
    if let Ok(entries) = fs::read_dir(ssh_dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.is_file() {
                let name = path.file_name().unwrap_or_default().to_string_lossy().to_string();
                if name.starts_with("id_") && !name.ends_with(".pub") {
                    keys.push(crate::models::SshKey {
                        filename: name.clone(),
                        is_private: true,
                        content: None,
                    });
                } else if name.ends_with(".pub") {
                    let content = fs::read_to_string(&path).ok();
                    keys.push(crate::models::SshKey {
                        filename: name.clone(),
                        is_private: false,
                        content,
                    });
                }
            }
        }
    }
    Ok(keys)
}

pub fn generate_ssh_key() -> Result<String, String> {
    let ssh_dir = dirs::home_dir().ok_or("Home dir not found")?.join(".ssh");
    if !ssh_dir.exists() {
        fs::create_dir_all(&ssh_dir).map_err(|e| e.to_string())?;
    }
    
    let key_path = ssh_dir.join("id_ed25519");
    if key_path.exists() {
        return Err("id_ed25519 already exists".into());
    }

    let output = Command::new("ssh-keygen")
        .args(&["-t", "ed25519", "-f", key_path.to_str().unwrap(), "-N", ""])
        .output()
        .map_err(|e| e.to_string())?;

    if !output.status.success() {
        return Err(String::from_utf8_lossy(&output.stderr).to_string());
    }

    let pub_key_path = ssh_dir.join("id_ed25519.pub");
    fs::read_to_string(pub_key_path).map_err(|e| e.to_string())
}

pub fn test_tcp_port(hostname: &str, port: u16) -> Result<bool, String> {
    let addr = format!("{}:{}", hostname, port);
    match TcpStream::connect_timeout(&addr.parse().map_err(|_| "Invalid address")?, Duration::from_secs(5)) {
        Ok(_) => Ok(true),
        Err(_) => Ok(false),
    }
}

pub fn scan_host_fingerprint(hostname: &str, port: u16) -> Result<String, String> {
    let output = Command::new("ssh-keyscan")
        .args(&["-p", &port.to_string(), hostname])
        .output()
        .map_err(|e| e.to_string())?;

    if output.status.success() {
        Ok(String::from_utf8_lossy(&output.stdout).to_string())
    } else {
        Err(String::from_utf8_lossy(&output.stderr).to_string())
    }
}

pub fn install_public_key(hostname: &str, port: u16, username: &str, password: &str, pub_key_content: &str) -> Result<(), String> {
    let tcp = TcpStream::connect(format!("{}:{}", hostname, port)).map_err(|e| e.to_string())?;
    let mut sess = Session::new().unwrap();
    sess.set_tcp_stream(tcp);
    sess.handshake().map_err(|e| e.to_string())?;

    sess.userauth_password(username, password).map_err(|e| e.to_string())?;

    if !sess.authenticated() {
        return Err("Authentication failed".into());
    }

    // Create ~/.ssh
    let mut channel = sess.channel_session().map_err(|e| e.to_string())?;
    channel.exec("mkdir -p ~/.ssh && chmod 700 ~/.ssh").map_err(|e| e.to_string())?;
    channel.wait_close().map_err(|e| e.to_string())?;

    // Append to authorized_keys
    let mut channel = sess.channel_session().map_err(|e| e.to_string())?;
    let cmd = format!("echo '{}' >> ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys", pub_key_content.trim());
    channel.exec(&cmd).map_err(|e| e.to_string())?;
    channel.wait_close().map_err(|e| e.to_string())?;

    Ok(())
}

pub fn test_key_login(hostname: &str, port: u16, username: &str, private_key_path: &str) -> Result<bool, String> {
    let output = Command::new("ssh")
        .args(&[
            "-o", "BatchMode=yes",
            "-o", "StrictHostKeyChecking=no", // since we scanned fingerprint, maybe safe for test
            "-i", private_key_path,
            "-p", &port.to_string(),
            &format!("{}@{}", username, hostname),
            "echo 'success'"
        ])
        .output()
        .map_err(|e| e.to_string())?;

    let stdout = String::from_utf8_lossy(&output.stdout);
    if stdout.contains("success") {
        Ok(true)
    } else {
        Err(String::from_utf8_lossy(&output.stderr).to_string())
    }
}

pub fn update_ssh_config(alias: &str, hostname: &str, port: u16, username: &str, private_key_path: &str) -> Result<(), String> {
    let ssh_dir = dirs::home_dir().ok_or("Home dir not found")?.join(".ssh");
    if !ssh_dir.exists() {
        fs::create_dir_all(&ssh_dir).map_err(|e| e.to_string())?;
    }
    
    let config_path = ssh_dir.join("config");
    
    // Backup
    if config_path.exists() {
        let backup_path = ssh_dir.join(format!("config.bak.{}", chrono::Local::now().timestamp()));
        fs::copy(&config_path, &backup_path).map_err(|e| e.to_string())?;
    }

    let mut existing_config = String::new();
    if config_path.exists() {
        existing_config = fs::read_to_string(&config_path).unwrap_or_default();
    }

    let block = format!(
        "\nHost {}\n    HostName {}\n    User {}\n    Port {}\n    IdentityFile {}\n    IdentitiesOnly yes\n",
        alias, hostname, username, port, private_key_path
    );

    // Simple append logic for MVP - robust parsing is complex in rust without specialized crate
    if !existing_config.contains(&format!("Host {}", alias)) {
        let mut file = OpenOptions::new()
            .create(true)
            .append(true)
            .open(&config_path)
            .map_err(|e| e.to_string())?;
        
        file.write_all(block.as_bytes()).map_err(|e| e.to_string())?;
    } else {
        // If it contains, for MVP we just inform. Full parser could be done here.
        // TODO: Full parse and replace block
        return Err("Alias already exists in config. Update logic to be implemented.".into());
    }

    Ok(())
}
