import { Link, useLocation } from "react-router-dom"
import { Home, Server, Key, FileText, Settings, Plus } from "lucide-react"
import { cn } from "../../lib/utils"

const navigation = [
  { name: "Painel", href: "/", icon: Home },
  { name: "Servidores", href: "/hosts", icon: Server },
  { name: "Novo Servidor", href: "/hosts/new", icon: Plus },
  { name: "Chaves SSH", href: "/keys", icon: Key },
  { name: "Logs", href: "/logs", icon: FileText },
  { name: "Configurações", href: "/settings", icon: Settings },
]

export default function Sidebar() {
  const location = useLocation()

  return (
    <div className="flex h-full w-64 flex-col bg-card border-r border-border">
      <div className="flex h-16 shrink-0 items-center px-6">
        <h1 className="text-xl font-bold text-primary flex items-center gap-2">
          <Server className="h-6 w-6 text-accent-foreground" />
          WL Tech SSH
        </h1>
      </div>
      <div className="flex flex-1 flex-col overflow-y-auto px-4 py-4">
        <nav className="flex-1 space-y-1">
          {navigation.map((item) => {
            const isActive = location.pathname === item.href
            return (
              <Link
                key={item.name}
                to={item.href}
                className={cn(
                  isActive
                    ? "bg-secondary text-primary"
                    : "text-muted-foreground hover:bg-secondary/50 hover:text-primary",
                  "group flex items-center rounded-md px-3 py-2 text-sm font-medium transition-colors"
                )}
              >
                <item.icon
                  className={cn(
                    isActive ? "text-primary" : "text-muted-foreground group-hover:text-primary",
                    "mr-3 h-5 w-5 shrink-0"
                  )}
                  aria-hidden="true"
                />
                {item.name}
              </Link>
            )
          })}
        </nav>
      </div>
    </div>
  )
}
