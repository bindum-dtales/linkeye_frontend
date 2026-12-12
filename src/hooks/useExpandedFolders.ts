/**
 * Sidebar expand/collapse state.
 *
 * Persisted to localStorage (TRD §6 — permitted "only if it improves UX"; on a
 * 40-page tree, losing your place on every navigation is the worse outcome).
 *
 * Ancestors of the active page open automatically, so a deep link never lands
 * on a collapsed tree — but the reader always has the last word: collapsing a
 * branch (one toggle, or Collapse all) closes it even when it holds the active
 * page. Navigating to another page re-opens that page's ancestors.
 *
 * `nodes` is the tree currently in the sidebar — one product space. Expand all
 * and Collapse all act on that space only, so collapsing Matrix leaves the
 * folders a reader had open in the Neo guide exactly as they were.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { allFolderPaths, ancestorFolderPaths } from '@/lib/docs'
import type { DocNode } from '@/lib/docs.types'

const STORAGE_KEY = 'docs:expanded-folders'

function readStored(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : []
  } catch {
    return []
  }
}

export function useExpandedFolders(activePath: string, nodes: DocNode[]) {
  const [open, setOpen] = useState<Set<string>>(() => new Set(readStored()))
  /** Folders the reader closed explicitly; these win over automatic opening. */
  const [closed, setClosed] = useState<Set<string>>(() => new Set())

  const implicit = useMemo(
    () => new Set(ancestorFolderPaths(activePath, nodes)),
    [activePath, nodes],
  )

  // A new page always reveals itself, even inside a branch closed earlier.
  useEffect(() => {
    setClosed((prev) => {
      if (![...implicit].some((path) => prev.has(path))) return prev
      return new Set([...prev].filter((path) => !implicit.has(path)))
    })
  }, [implicit])

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...open]))
    } catch {
      /* storage unavailable (private mode, quota) — expansion is non-essential */
    }
  }, [open])

  const isExpanded = useCallback(
    (path: string) => !closed.has(path) && (implicit.has(path) || open.has(path)),
    [closed, implicit, open],
  )

  const toggle = useCallback(
    (path: string) => {
      const expanded = isExpanded(path)
      setOpen((prev) => {
        const next = new Set(prev)
        if (expanded) next.delete(path)
        else next.add(path)
        return next
      })
      setClosed((prev) => {
        const next = new Set(prev)
        if (expanded) next.add(path)
        else next.delete(path)
        return next
      })
    },
    [isExpanded],
  )

  const expandAll = useCallback(() => {
    const all = allFolderPaths(nodes)
    setOpen((prev) => new Set([...prev, ...all]))
    setClosed((prev) => new Set([...prev].filter((path) => !all.includes(path))))
  }, [nodes])

  const collapseAll = useCallback(() => {
    const all = new Set(allFolderPaths(nodes))
    setOpen((prev) => new Set([...prev].filter((path) => !all.has(path))))
    setClosed((prev) => new Set([...prev, ...all]))
  }, [nodes])

  return { isExpanded, toggle, expandAll, collapseAll }
}
