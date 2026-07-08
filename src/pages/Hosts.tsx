import { useEffect, useState } from "react"
import { invoke } from "@tauri-apps/api/core"
import { Server, Trash2, Edit } from "lucide-react"

interface Host {
  id: number;
  friendly_name: string;
  alias: string;
  hostname: string;
  port: number;
  username: string;
  group_name: string;
  status: string;
}

export default function Hosts() {
  const [hosts, setHosts] = useState<Host[]>([])

  const loadHosts = () => {
    invoke<Host[]>("list_hosts")
      .then(setHosts)
      .catch(console.error)
  }

  useEffect(() => {
    loadHosts()
  }, [])

  const deleteHost = async (id: number) => {
    try {
      await invoke("delete_host", { id })
      loadHosts()
    } catch (e) {
      console.error(e)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">Servidores</h2>
      </div>

      <div className="rounded-md border bg-card">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b">
            <tr>
              <th className="px-6 py-3">Nome</th>
              <th className="px-6 py-3">Alias</th>
              <th className="px-6 py-3">Host</th>
              <th className="px-6 py-3">Usuário</th>
              <th className="px-6 py-3">Status</th>
              <th className="px-6 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody>
            {hosts.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-muted-foreground">
                  Nenhum servidor cadastrado.
                </td>
              </tr>
            ) : (
              hosts.map((host) => (
                <tr key={host.id} className="border-b last:border-0 hover:bg-muted/50">
                  <td className="px-6 py-4 font-medium flex items-center gap-2">
                    <Server className="w-4 h-4 text-muted-foreground" />
                    {host.friendly_name}
                  </td>
                  <td className="px-6 py-4">{host.alias}</td>
                  <td className="px-6 py-4">{host.hostname}:{host.port}</td>
                  <td className="px-6 py-4">{host.username}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      host.status === 'Ready' ? 'bg-green-500/10 text-green-500' :
                      host.status === 'Failed' ? 'bg-red-500/10 text-red-500' :
                      'bg-yellow-500/10 text-yellow-500'
                    }`}>
                      {host.status === 'Ready' ? 'Pronto' : host.status === 'Failed' ? 'Falha' : 'Pendente'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right space-x-2">
                    <button className="text-muted-foreground hover:text-primary transition-colors">
                      <Edit className="w-4 h-4" />
                    </button>
                    <button onClick={() => deleteHost(host.id)} className="text-muted-foreground hover:text-destructive transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
