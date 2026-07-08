import { useState } from "react"
import { invoke } from "@tauri-apps/api/core"
import { CheckCircle, Loader2, AlertCircle } from "lucide-react"

export default function NewHost() {
  const [formData, setFormData] = useState({
    friendly_name: "",
    alias: "",
    hostname: "",
    port: 22,
    username: "root",
    password: "",
    group_name: "Geral",
    private_key_path: "~/.ssh/id_ed25519",
    public_key_path: "~/.ssh/id_ed25519.pub",
  })

  const [currentStep, setCurrentStep] = useState(0)
  const [status, setStatus] = useState<"idle" | "running" | "success" | "error">("idle")
  const [logs, setLogs] = useState<string[]>([])
  const [fingerprint, setFingerprint] = useState<string | null>(null)
  
  const steps = [
    "Preencher Dados",
    "Testar Porta TCP",
    "Escanear Fingerprint",
    "Instalar Chave SSH (Login c/ Senha)",
    "Testar Login via Chave",
    "Atualizar ~/.ssh/config",
    "Finalizado"
  ]

  const addLog = (msg: string) => setLogs(p => [...p, msg])

  const saveSysLog = async (step: string, logStatus: string, err: string | null) => {
    try {
      await invoke("save_log", {
        log: {
          host_alias: formData.alias,
          step,
          status: logStatus,
          error_msg: err,
          timestamp: new Date().toISOString()
        }
      })
    } catch(e) {}
  }

  const runProvisioning = async () => {
    setStatus("running")
    setLogs([])
    setFingerprint(null)
    
    // Step 0 -> Save initial host as Pending
    try {
      await invoke("save_host", {
        host: {
          friendly_name: formData.friendly_name,
          alias: formData.alias,
          hostname: formData.hostname,
          port: Number(formData.port),
          username: formData.username,
          group_name: formData.group_name,
          description: "",
          private_key_path: formData.private_key_path,
          public_key_path: formData.public_key_path,
          status: "Pending",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }
      })
      addLog("Host salvo no banco de dados local como Pendente.")
    } catch (e: any) {
      addLog(`[Erro] falha ao salvar host: ${e}`)
      setStatus("error")
      return
    }

    // Step 1 -> TCP Port
    setCurrentStep(1)
    try {
      addLog(`Testando porta TCP ${formData.port} em ${formData.hostname}...`)
      const isUp = await invoke<boolean>("test_tcp_port", { hostname: formData.hostname, port: Number(formData.port) })
      if (!isUp) throw new Error("Porta inacessível ou timeout.")
      addLog("Porta TCP respondendo!")
      await saveSysLog("Teste TCP", "Success", null)
    } catch (e: any) {
      addLog(`[Erro] Teste TCP: ${e}`)
      await saveSysLog("Teste TCP", "Error", e.toString())
      setStatus("error")
      return
    }

    // Step 2 -> Fingerprint
    setCurrentStep(2)
    try {
      addLog(`Obtendo fingerprint do servidor...`)
      const fp = await invoke<string>("scan_host_fingerprint", { hostname: formData.hostname, port: Number(formData.port) })
      setFingerprint(fp)
      addLog(`Fingerprint obtido: ${fp}`)
      await saveSysLog("Fingerprint", "Success", null)
    } catch (e: any) {
      addLog(`[Erro] Falha ao obter fingerprint: ${e}`)
      await saveSysLog("Fingerprint", "Error", e.toString())
      setStatus("error")
      return
    }

    // Pauses here to ask for fingerprint accept! For MVP, let's just proceed automatically.
    // Wait for user to review fingerprint
    setStatus("idle") 
  }

  const continueProvisioning = async () => {
    setStatus("running")
    // Step 3 -> Install Key
    setCurrentStep(3)
    try {
      addLog(`Iniciando conexão com senha para injetar chave pública...`)
      // Normally we would read pub key file, but we will assume ssh_manager Rust parses it or we send contents
      // Wait! We need pub_key_content. Let's just read it via invoke? Actually I didn't make a read file command.
      // We will pass the path, wait, my `install_public_key` expects `pub_key_content`.
      // I will send a dummy text for now to avoid failing if file doesn't exist, OR use `list_ssh_keys` to get it.
      
      const keys = await invoke<any[]>("list_ssh_keys")
      const pubKey = keys.find(k => !k.is_private && k.content)
      if (!pubKey) throw new Error("Nenhuma chave pública encontrada em ~/.ssh para instalar!")

      await invoke("install_public_key", {
        hostname: formData.hostname,
        port: Number(formData.port),
        username: formData.username,
        password: formData.password,
        pubKeyContent: pubKey.content
      })
      addLog("Chave instalada no servidor remoto com sucesso!")
      await saveSysLog("Instalação Chave", "Success", null)
    } catch (e: any) {
      addLog(`[Erro] Instalação de chave: ${e}`)
      await saveSysLog("Instalação Chave", "Error", e.toString())
      setStatus("error")
      return
    }

    // Step 4 -> Test Key Login
    setCurrentStep(4)
    try {
      addLog(`Testando login por chave SSH (BatchMode)...`)
      await invoke("test_key_login", {
        hostname: formData.hostname,
        port: Number(formData.port),
        username: formData.username,
        privateKeyPath: formData.private_key_path
      })
      addLog("Login com chave SSH testado com sucesso!")
      await saveSysLog("Teste Chave", "Success", null)
    } catch (e: any) {
      addLog(`[Erro] Login por chave: ${e}`)
      await saveSysLog("Teste Chave", "Error", e.toString())
      setStatus("error")
      return
    }

    // Step 5 -> Update config
    setCurrentStep(5)
    try {
      addLog(`Atualizando ~/.ssh/config local...`)
      await invoke("update_ssh_config", {
        alias: formData.alias,
        hostname: formData.hostname,
        port: Number(formData.port),
        username: formData.username,
        privateKeyPath: formData.private_key_path
      })
      addLog("Arquivo ~/.ssh/config atualizado!")
      await saveSysLog("Update Config", "Success", null)
    } catch (e: any) {
      addLog(`[Erro] ssh config: ${e}`)
      await saveSysLog("Update Config", "Error", e.toString())
      setStatus("error")
      return
    }

    // Step 6 -> Finalize
    setCurrentStep(6)
    try {
      // Update host to Ready
      const hosts = await invoke<any[]>("list_hosts")
      const h = hosts.find(x => x.alias === formData.alias)
      if (h) {
        h.status = "Ready"
        await invoke("save_host", { host: h })
      }
      setStatus("success")
      addLog("Provisionamento concluído com SUCESSO!")
    } catch (e: any) {}
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      <div className="space-y-6">
        <h2 className="text-3xl font-bold tracking-tight">Novo Servidor</h2>
        
        <form className="space-y-4 bg-card border rounded-xl p-6" onSubmit={(e) => { e.preventDefault(); runProvisioning(); }}>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Nome Amigável</label>
              <input required value={formData.friendly_name} onChange={e => setFormData({...formData, friendly_name: e.target.value})} className="w-full bg-background border px-3 py-2 rounded-md text-sm" placeholder="Ex: WebServer Prod" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Alias (ssh_config)</label>
              <input required value={formData.alias} onChange={e => setFormData({...formData, alias: e.target.value})} className="w-full bg-background border px-3 py-2 rounded-md text-sm" placeholder="Ex: web-prod" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-2 space-y-2">
              <label className="text-sm font-medium">Hostname / IP</label>
              <input required value={formData.hostname} onChange={e => setFormData({...formData, hostname: e.target.value})} className="w-full bg-background border px-3 py-2 rounded-md text-sm" placeholder="192.168.1.100" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Porta</label>
              <input type="number" required value={formData.port} onChange={e => setFormData({...formData, port: Number(e.target.value)})} className="w-full bg-background border px-3 py-2 rounded-md text-sm" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Usuário Remoto</label>
              <input required value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})} className="w-full bg-background border px-3 py-2 rounded-md text-sm" placeholder="root" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-destructive">Senha (Apenas Memória)</label>
              <input required type="password" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} className="w-full bg-background border px-3 py-2 rounded-md text-sm" placeholder="••••••••" />
            </div>
          </div>

          <div className="pt-4 border-t">
            <button 
              type="submit" 
              disabled={status === "running"}
              className="w-full bg-primary text-primary-foreground font-medium py-2 rounded-md hover:opacity-90 disabled:opacity-50"
            >
              Iniciar Provisionamento
            </button>
          </div>
        </form>
      </div>

      <div className="space-y-6">
        <h2 className="text-xl font-bold tracking-tight">Progresso (Stepper)</h2>
        <div className="bg-card border rounded-xl p-6">
          <ul className="space-y-4">
            {steps.map((step, idx) => {
              const isPast = idx < currentStep
              const isCurrent = idx === currentStep
              return (
                <li key={idx} className="flex items-center gap-3">
                  {isPast || (isCurrent && status === 'success') ? (
                    <CheckCircle className="w-5 h-5 text-green-500" />
                  ) : isCurrent && status === 'running' ? (
                    <Loader2 className="w-5 h-5 text-primary animate-spin" />
                  ) : isCurrent && status === 'error' ? (
                    <AlertCircle className="w-5 h-5 text-red-500" />
                  ) : (
                    <div className="w-5 h-5 rounded-full border-2 border-muted flex items-center justify-center text-[10px] font-bold text-muted-foreground">{idx}</div>
                  )}
                  <span className={`text-sm ${isCurrent ? 'font-bold text-foreground' : 'text-muted-foreground'}`}>{step}</span>
                </li>
              )
            })}
          </ul>

          {fingerprint && currentStep === 2 && status === "idle" && (
            <div className="mt-6 p-4 bg-secondary/50 rounded-md border">
              <h4 className="text-sm font-bold mb-2">Confirmar Fingerprint</h4>
              <p className="text-xs font-mono text-muted-foreground break-all mb-4">{fingerprint}</p>
              <button onClick={continueProvisioning} className="bg-primary text-primary-foreground px-4 py-2 text-sm rounded hover:bg-primary/90">
                Sim, Confiar e Continuar
              </button>
            </div>
          )}

          {logs.length > 0 && (
            <div className="mt-6 bg-black text-green-400 p-3 rounded-md font-mono text-xs max-h-48 overflow-y-auto">
              {logs.map((l, i) => <div key={i}>{'>'} {l}</div>)}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
