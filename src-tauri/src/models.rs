use serde::{Serialize, Deserialize};

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct Host {
    pub id: Option<i64>,
    pub friendly_name: String,
    pub alias: String,
    pub hostname: String,
    pub port: u16,
    pub username: String,
    pub group_name: String,
    pub description: Option<String>,
    pub private_key_path: Option<String>,
    pub public_key_path: Option<String>,
    pub status: String,
    pub last_tested: Option<String>,
    pub created_at: Option<String>,
    pub updated_at: Option<String>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct SshKey {
    pub filename: String,
    pub is_private: bool,
    pub content: Option<String>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct LogEntry {
    pub id: Option<i64>,
    pub host_alias: String,
    pub step: String,
    pub status: String,
    pub error_msg: Option<String>,
    pub timestamp: String,
}
