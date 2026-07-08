import { useEffect, useState } from "react"
import { invoke } from "@tauri-apps/api/core"
import { Server, CheckCircle, AlertCircle, Clock } from "lucide-react"

interface Host {
  id: number;
  status: string;
  group_name: string;
}

export default function Dashboard() {
  const [hosts, setHosts] = useState<Host[]>([])

  useEffect(() => {
    invoke<Host[]>("list_hosts")
      .then(setHosts)
      .catch(console.error)
  }, [])

  const readyHosts = hosts.filter(h => h.status === "Ready").length
  const pendingHosts = hosts.filter(h => h.status === "Pending").length
  const failedHosts = hosts.filter(h => h.status === "Failed").length

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold tracking-tight">Painel</h2>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border bg-card text-card-foreground shadow">
          <div className="p-6 flex flex-row items-center justify-between space-y-0 pb-2">
            <h3 className="tracking-tight text-sm font-medium">Total de Servidores</h3>
            <Server className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="p-6 pt-0">
            <div className="text-2xl font-bold">{hosts.length}</div>
          </div>
        </div>

        <div className="rounded-xl border bg-card text-card-foreground shadow">
          <div className="p-6 flex flex-row items-center justify-between space-y-0 pb-2">
            <h3 className="tracking-tight text-sm font-medium">Prontos</h3>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </div>
          <div className="p-6 pt-0">
            <div className="text-2xl font-bold">{readyHosts}</div>
          </div>
        </div>

        <div className="rounded-xl border bg-card text-card-foreground shadow">
          <div className="p-6 flex flex-row items-center justify-between space-y-0 pb-2">
            <h3 className="tracking-tight text-sm font-medium">Pendentes</h3>
            <Clock className="h-4 w-4 text-yellow-500" />
          </div>
          <div className="p-6 pt-0">
            <div className="text-2xl font-bold">{pendingHosts}</div>
          </div>
        </div>

        <div className="rounded-xl border bg-card text-card-foreground shadow">
          <div className="p-6 flex flex-row items-center justify-between space-y-0 pb-2">
            <h3 className="tracking-tight text-sm font-medium">Com Falha</h3>
            <AlertCircle className="h-4 w-4 text-red-500" />
          </div>
          <div className="p-6 pt-0">
            <div className="text-2xl font-bold">{failedHosts}</div>
          </div>
        </div>
      </div>
    </div>
  )
}
