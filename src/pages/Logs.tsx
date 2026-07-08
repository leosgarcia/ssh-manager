import { useEffect, useState } from "react"
import { invoke } from "@tauri-apps/api/core"
import { Clock, AlertCircle, CheckCircle } from "lucide-react"

interface LogEntry {
  id: number;
  host_alias: string;
  step: string;
  status: string;
  error_msg: string | null;
  timestamp: string;
}

export default function Logs() {
  const [logs, setLogs] = useState<LogEntry[]>([])

  useEffect(() => {
    invoke<LogEntry[]>("get_logs")
      .then(setLogs)
      .catch(console.error)
  }, [])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">Logs do Sistema</h2>
      </div>

      <div className="rounded-md border bg-card">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b">
            <tr>
              <th className="px-6 py-3">Data/Hora</th>
              <th className="px-6 py-3">Host (Alias)</th>
              <th className="px-6 py-3">Etapa</th>
              <th className="px-6 py-3">Status</th>
              <th className="px-6 py-3">Detalhes</th>
            </tr>
          </thead>
          <tbody>
            {logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">
                  Nenhum log registrado.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id} className="border-b last:border-0 hover:bg-muted/50">
                  <td className="px-6 py-4 whitespace-nowrap text-muted-foreground font-mono text-xs">
                    {log.timestamp}
                  </td>
                  <td className="px-6 py-4 font-medium">{log.host_alias}</td>
                  <td className="px-6 py-4">{log.step}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      {log.status === 'Success' ? (
                        <CheckCircle className="w-4 h-4 text-green-500" />
                      ) : log.status === 'Error' ? (
                        <AlertCircle className="w-4 h-4 text-red-500" />
                      ) : (
                        <Clock className="w-4 h-4 text-yellow-500" />
                      )}
                      <span className={`text-xs font-medium ${
                        log.status === 'Success' ? 'text-green-500' :
                        log.status === 'Error' ? 'text-red-500' : 'text-yellow-500'
                      }`}>
                        {log.status}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-xs font-mono text-red-400">
                    {log.error_msg || '-'}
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
