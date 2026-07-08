use rusqlite::{Connection, Result};
use std::path::PathBuf;
use crate::models::{Host, LogEntry};

pub fn init_db(db_path: &PathBuf) -> Result<Connection> {
    let conn = Connection::open(db_path)?;

    conn.execute(
        "CREATE TABLE IF NOT EXISTS hosts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            friendly_name TEXT NOT NULL,
            alias TEXT NOT NULL UNIQUE,
            hostname TEXT NOT NULL,
            port INTEGER NOT NULL,
            username TEXT NOT NULL,
            group_name TEXT NOT NULL,
            description TEXT,
            private_key_path TEXT,
            public_key_path TEXT,
            status TEXT NOT NULL,
            last_tested TEXT,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )",
        [],
    )?;

    conn.execute(
        "CREATE TABLE IF NOT EXISTS logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            host_alias TEXT NOT NULL,
            step TEXT NOT NULL,
            status TEXT NOT NULL,
            error_msg TEXT,
            timestamp TEXT NOT NULL
        )",
        [],
    )?;

    Ok(conn)
}

pub fn get_hosts(conn: &Connection) -> Result<Vec<Host>> {
    let mut stmt = conn.prepare("SELECT * FROM hosts")?;
    let host_iter = stmt.query_map([], |row| {
        Ok(Host {
            id: row.get(0)?,
            friendly_name: row.get(1)?,
            alias: row.get(2)?,
            hostname: row.get(3)?,
            port: row.get(4)?,
            username: row.get(5)?,
            group_name: row.get(6)?,
            description: row.get(7)?,
            private_key_path: row.get(8)?,
            public_key_path: row.get(9)?,
            status: row.get(10)?,
            last_tested: row.get(11)?,
            created_at: row.get(12)?,
            updated_at: row.get(13)?,
        })
    })?;

    let mut hosts = Vec::new();
    for host in host_iter {
        hosts.push(host?);
    }
    Ok(hosts)
}

pub fn save_host(conn: &Connection, host: &Host) -> Result<usize> {
    if let Some(id) = host.id {
        conn.execute(
            "UPDATE hosts SET 
                friendly_name = ?1, alias = ?2, hostname = ?3, port = ?4, username = ?5, 
                group_name = ?6, description = ?7, private_key_path = ?8, public_key_path = ?9, 
                status = ?10, last_tested = ?11, updated_at = ?12
             WHERE id = ?13",
            rusqlite::params![
                host.friendly_name, host.alias, host.hostname, host.port, host.username,
                host.group_name, host.description, host.private_key_path, host.public_key_path,
                host.status, host.last_tested, host.updated_at, id
            ],
        )
    } else {
        conn.execute(
            "INSERT INTO hosts (
                friendly_name, alias, hostname, port, username, group_name, description, 
                private_key_path, public_key_path, status, last_tested, created_at, updated_at
            ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13)",
            rusqlite::params![
                host.friendly_name, host.alias, host.hostname, host.port, host.username,
                host.group_name, host.description, host.private_key_path, host.public_key_path,
                host.status, host.last_tested, host.created_at, host.updated_at
            ],
        )
    }
}

pub fn delete_host(conn: &Connection, id: i64) -> Result<usize> {
    conn.execute("DELETE FROM hosts WHERE id = ?1", [id])
}

pub fn save_log(conn: &Connection, log: &LogEntry) -> Result<usize> {
    conn.execute(
        "INSERT INTO logs (host_alias, step, status, error_msg, timestamp) VALUES (?1, ?2, ?3, ?4, ?5)",
        rusqlite::params![log.host_alias, log.step, log.status, log.error_msg, log.timestamp],
    )
}

pub fn get_logs(conn: &Connection) -> Result<Vec<LogEntry>> {
    let mut stmt = conn.prepare("SELECT * FROM logs ORDER BY timestamp DESC")?;
    let iter = stmt.query_map([], |row| {
        Ok(LogEntry {
            id: row.get(0)?,
            host_alias: row.get(1)?,
            step: row.get(2)?,
            status: row.get(3)?,
            error_msg: row.get(4)?,
            timestamp: row.get(5)?,
        })
    })?;

    let mut logs = Vec::new();
    for l in iter {
        logs.push(l?);
    }
    Ok(logs)
}
