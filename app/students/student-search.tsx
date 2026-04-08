"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { Input } from "@/components/ui/input"
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select"
import { Search } from "lucide-react"
import type { Class } from "@/lib/types"
import { useCallback, useState, useTransition } from "react"

interface StudentSearchProps {
  classes: Class[]
}

export function StudentSearch({ classes }: StudentSearchProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()
  const [search, setSearch] = useState(searchParams.get("search") || "")

  const updateParams = useCallback((key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value) {
      params.set(key, value)
    } else {
      params.delete(key)
    }
    startTransition(() => {
      router.push(`/students?${params.toString()}`)
    })
  }, [router, searchParams])

  const handleSearch = (value: string) => {
    setSearch(value)
    // Debounce search
    const timeout = setTimeout(() => {
      updateParams("search", value)
    }, 300)
    return () => clearTimeout(timeout)
  }

  return (
    <div className="flex flex-col sm:flex-row gap-3">
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by name or ID..."
          value={search}
          onChange={(e) => handleSearch(e.target.value)}
          className="pl-10 min-h-[44px]"
        />
      </div>
      <Select
        value={searchParams.get("class") || "all"}
        onValueChange={(value) => updateParams("class", value === "all" ? "" : value)}
      >
        <SelectTrigger className="min-h-[44px] sm:w-48">
          <SelectValue placeholder="Filter by class" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Classes</SelectItem>
          {classes.map((cls) => (
            <SelectItem key={cls.id} value={cls.id}>
              {cls.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
