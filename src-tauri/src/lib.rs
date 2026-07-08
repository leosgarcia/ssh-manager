

mod models;
mod db;
mod ssh_manager;

use std::sync::Mutex;
use tauri::State;
use rusqlite::Connection;

struct AppState {
    db_conn: Mutex<Connection>,
}

#[tauri::command]
fn list_hosts(state: State<AppState>) -> Result<Vec<models::Host>, String> {
    let conn = state.db_conn.lock().unwrap();
    db::get_hosts(&conn).map_err(|e| e.to_string())
}

#[tauri::command]
fn save_host(state: State<AppState>, host: models::Host) -> Result<usize, String> {
    let conn = state.db_conn.lock().unwrap();
    db::save_host(&conn, &host).map_err(|e| e.to_string())
}

#[tauri::command]
fn delete_host(state: State<AppState>, id: i64) -> Result<usize, String> {
    let conn = state.db_conn.lock().unwrap();
    db::delete_host(&conn, id).map_err(|e| e.to_string())
}

#[tauri::command]
fn list_ssh_keys() -> Result<Vec<models::SshKey>, String> {
    ssh_manager::list_ssh_keys()
}

#[tauri::command]
fn generate_ssh_key() -> Result<String, String> {
    ssh_manager::generate_ssh_key()
}

#[tauri::command]
fn test_tcp_port(hostname: String, port: u16) -> Result<bool, String> {
    ssh_manager::test_tcp_port(&hostname, port)
}

#[tauri::command]
fn scan_host_fingerprint(hostname: String, port: u16) -> Result<String, String> {
    ssh_manager::scan_host_fingerprint(&hostname, port)
}

#[tauri::command]
fn install_public_key(
    hostname: String, 
    port: u16, 
    username: String, 
    password: String, // from memory, not saved
    pub_key_content: String
) -> Result<(), String> {
    ssh_manager::install_public_key(&hostname, port, &username, &password, &pub_key_content)
}

#[tauri::command]
fn test_key_login(hostname: String, port: u16, username: String, private_key_path: String) -> Result<bool, String> {
    ssh_manager::test_key_login(&hostname, port, &username, &private_key_path)
}

#[tauri::command]
fn update_ssh_config(
    alias: String, 
    hostname: String, 
    port: u16, 
    username: String, 
    private_key_path: String
) -> Result<(), String> {
    ssh_manager::update_ssh_config(&alias, &hostname, port, &username, &private_key_path)
}

#[tauri::command]
fn get_logs(state: State<AppState>) -> Result<Vec<models::LogEntry>, String> {
    let conn = state.db_conn.lock().unwrap();
    db::get_logs(&conn).map_err(|e| e.to_string())
}

#[tauri::command]
fn save_log(state: State<AppState>, log: models::LogEntry) -> Result<usize, String> {
    let conn = state.db_conn.lock().unwrap();
    db::save_log(&conn, &log).map_err(|e| e.to_string())
}

pub fn run() {
    let db_path = dirs::data_local_dir()
        .unwrap_or(std::path::PathBuf::from("."))
        .join("wl_tech_ssh_manager.db");
        
    let conn = db::init_db(&db_path).expect("Failed to initialize database");

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(AppState {
            db_conn: Mutex::new(conn),
        })
        .invoke_handler(tauri::generate_handler![
            list_hosts,
            save_host,
            delete_host,
            list_ssh_keys,
            generate_ssh_key,
            test_tcp_port,
            scan_host_fingerprint,
            install_public_key,
            test_key_login,
            update_ssh_config,
            get_logs,
            save_log
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
