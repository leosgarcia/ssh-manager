import { useEffect, useState } from "react"
import { invoke } from "@tauri-apps/api/core"
import { Key, Plus, FileText } from "lucide-react"

interface SshKey {
  filename: string;
  is_private: boolean;
  content: string | null;
}

export default function SshKeys() {
  const [keys, setKeys] = useState<SshKey[]>([])
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadKeys = () => {
    invoke<SshKey[]>("list_ssh_keys")
      .then(setKeys)
      .catch(console.error)
  }

  useEffect(() => {
    loadKeys()
  }, [])

  const handleGenerate = async () => {
    setIsGenerating(true)
    setError(null)
    try {
      await invoke("generate_ssh_key")
      loadKeys()
    } catch (e: any) {
      setError(e.toString())
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">Chaves SSH</h2>
        <button 
          onClick={handleGenerate}
          disabled={isGenerating}
          className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-md hover:bg-primary/90 transition-colors disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          {isGenerating ? "Gerando..." : "Gerar Nova Chave (ED25519)"}
        </button>
      </div>

      {error && (
        <div className="bg-destructive/10 text-destructive px-4 py-3 rounded-md border border-destructive/20">
          {error}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {keys.map((key) => (
          <div key={key.filename} className="rounded-xl border bg-card text-card-foreground shadow p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-secondary rounded-lg">
                <Key className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold">{key.filename}</h3>
                <p className="text-sm text-muted-foreground">
                  {key.is_private ? 'Chave Privada' : 'Chave Pública'}
                </p>
              </div>
            </div>
            
            {!key.is_private && key.content && (
              <div className="mt-4">
                <div className="text-xs text-muted-foreground mb-2 flex items-center justify-between">
                  <span>Conteúdo da chave</span>
                  <button 
                    onClick={() => navigator.clipboard.writeText(key.content || '')}
                    className="flex items-center gap-1 hover:text-primary transition-colors"
                  >
                    <FileText className="w-3 h-3" /> Copiar
                  </button>
                </div>
                <div className="bg-secondary/50 p-3 rounded-md text-xs font-mono break-all text-muted-foreground max-h-32 overflow-y-auto">
                  {key.content}
                </div>
              </div>
            )}
          </div>
        ))}

        {keys.length === 0 && (
          <div className="col-span-full py-12 text-center text-muted-foreground border-2 border-dashed rounded-xl">
            Nenhuma chave SSH encontrada em ~/.ssh
          </div>
        )}
      </div>
    </div>
  )
}
