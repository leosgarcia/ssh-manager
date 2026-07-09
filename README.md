<div align="center">
  <h1>🛡️ SSH Manager</h1>
  <p><strong>A modern, secure, and intuitive desktop application to automate SSH key provisioning.</strong></p>

  [![Tauri](https://img.shields.io/badge/Tauri-v2-blue?logo=tauri)](https://tauri.app/)
  [![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev/)
  [![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?logo=typescript)](https://www.typescriptlang.org/)
  [![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-38B2AC?logo=tailwind-css)](https://tailwindcss.com/)
  [![Rust](https://img.shields.io/badge/Rust-Backend-000000?logo=rust)](https://www.rust-lang.org/)
</div>

<br />

## 🌟 Overview

**SSH Manager** simplifies the process of configuring SSH access to remote servers. Built with **Tauri 2**, **React**, **TypeScript**, and a **Rust** backend, it ensures blazing-fast performance, low memory footprint, and high security.

Instead of manually editing `~/.ssh/config` or running `ssh-copy-id`, you simply provide the server details, and SSH Manager handles the rest securely!

## ✨ Features

- **🔑 Key Management**: Easily generate and check your local `ED25519` SSH keys.
- **🚀 One-Click Provisioning**: Provide your server details and initial password to automatically:
  - Verify port connectivity.
  - Fetch and store server fingerprints.
  - Create the `~/.ssh` directory remotely (if missing).
  - Add your public key to the server's `authorized_keys`.
  - Validate the new key-based login.
- **📝 Automatic Config Updater**: Automatically safely updates your local `~/.ssh/config` and creates backups before any modification.
- **🔒 Secure Architecture**: Passwords are *never* saved to disk. They are sent directly in memory to the Rust backend using `libssh2`.

## 🛠️ Requirements

Before you begin, ensure you have met the following requirements:

- [Node.js](https://nodejs.org/) (v18+)
- [Rust & Cargo](https://www.rust-lang.org/tools/install)
- [Tauri CLI](https://tauri.app/v1/guides/getting-started/setup/)
- OpenSSH Client enabled on your system (Native on Windows 10/11, macOS, Linux).

## 🚀 Getting Started

### 1. Install Dependencies

Clone the repository and install the Node.js packages:

```bash
git clone https://github.com/leosgarcia/ssh-manager.git
cd ssh-manager
npm install
```

### 2. Development Mode

Run the app in development mode with hot-reloading:

```bash
npm run tauri dev
```

*This will compile the Rust backend and spin up the Vite development server.*

### 3. Build for Production

Generate the final optimized executable for your operating system:

```bash
npm run tauri build
```

*For Windows, the `.msi` installer and standalone executable will be generated inside `src-tauri/target/release/bundle`.*

## 📖 How to Use

1. **Manage Keys**: Go to the **SSH Keys** section to generate a new ED25519 key (`~/.ssh/id_ed25519`) if you don't already have one.
2. **Add a Server**: Go to **New Host** and fill in your remote server's connection details.
3. **Provision**: Enter the initial server password. The app will securely use it only once to copy your SSH key over.
4. **Done!**: The app tests the key login and automatically updates your local SSH config. From now on, you can connect securely without passwords!

## ⚠️ Known Limitations

- **(MVP)** The `~/.ssh/config` parser currently appends new configurations and will error if an alias already exists. Advanced config editing is planned for future releases.
- Password-based provisioning requires the native `ssh2` Rust crate to be compiled locally.

---

<div align="center">
  <i>Developed with ❤️ for a better developer experience.</i>
</div>

---
<div align="center">
  <a href="https://buymeacoffee.com/leosgarcia" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" style="height: 60px !important;width: 217px !important;" ></a>
</div>

