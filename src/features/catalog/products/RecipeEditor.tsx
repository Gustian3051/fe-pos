'use client'

import { Trash2 } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { FormDialog, TextInput } from '@/components/form/fields'
import { QueryState } from '@/components/state/states'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api/client'
import type { Product, RecipeLine } from '@/lib/api/types'
import { formatQty, parseQtyInput } from '@/lib/money'
import { useDebounced } from '@/lib/useDebounced'

type LineForm = { ingredientProductUnitId: string; ingredientName: string; qty: string }

function IngredientPicker({ onPick }: { onPick: (unitId: string, name: string) => void }) {
  const [search, setSearch] = useState('')
  const term = useDebounced(search.trim(), 250)
  const query = useQuery({
    queryKey: ['recipe-ingredient-picker', term],
    queryFn: () => api<Product[]>('GET', `/products?limit=20&search=${encodeURIComponent(term)}`),
    enabled: term.length > 0,
  })
  return (
    <div className="space-y-2">
      <TextInput aria-label="Cari bahan" placeholder="Cari bahan (nama atau SKU)" value={search} onChange={(e) => setSearch(e.target.value)} />
      {term && query.data?.data.length === 0 && <p className="text-sm text-muted-foreground">Tidak ditemukan.</p>}
      {term && (
        <ul className="flex flex-wrap gap-2">
          {query.data?.data
            .filter((p) => p.inventory_mode !== 'RECIPE' && p.inventory_mode !== 'PACKAGED' && p.is_active)
            .flatMap((p) =>
              p.units.filter((u) => u.is_active).map((u) => (
                <li key={u.id}>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 text-sm"
                    onClick={() => {
                      onPick(u.id, `${p.name} — ${u.unit_name}`)
                      setSearch('')
                    }}
                  >
                    {p.name} — {u.unit_name}
                  </Button>
                </li>
              )),
            )}
        </ul>
      )}
    </div>
  )
}

export function RecipeEditor({ productId, onClose }: { productId: string; onClose: () => void }) {
  const client = useQueryClient()
  const recipeQuery = useQuery({
    queryKey: ['recipe', productId],
    queryFn: () => api<RecipeLine[]>('GET', `/products/${productId}/recipe`),
  })
  const [lines, setLines] = useState<LineForm[]>([])
  const [loaded, setLoaded] = useState(false)

  if (recipeQuery.data && !loaded) {
    setLoaded(true)
    setLines(
      recipeQuery.data.data.map((l) => ({
        ingredientProductUnitId: l.ingredient_product_unit_id,
        ingredientName: l.ingredient_product_unit_id,
        qty: formatQty(l.qty_per_base_unit),
      })),
    )
  }

  const addLine = (unitId: string, name: string) => {
    if (lines.some((l) => l.ingredientProductUnitId === unitId)) return
    setLines((prev) => [...prev, { ingredientProductUnitId: unitId, ingredientName: name, qty: '1' }])
  }
  const setQty = (i: number, qty: string) => setLines((prev) => prev.map((l, j) => (j === i ? { ...l, qty } : l)))
  const removeLine = (i: number) => setLines((prev) => prev.filter((_, j) => j !== i))

  const submit = async () => {
    const apiLines = lines.map((l, i) => {
      const qty = parseQtyInput(l.qty)
      if (!qty || qty === '0') throw new Error(`Baris ${i + 1}: jumlah tidak sah.`)
      return { ingredient_product_unit_id: l.ingredientProductUnitId, qty_per_base_unit: qty }
    })
    await api('PUT', `/products/${productId}/recipe`, { body: { lines: apiLines } })
    await client.invalidateQueries({ queryKey: ['recipe', productId] })
    await client.invalidateQueries({ queryKey: ['product', productId] })
  }

  return (
    <FormDialog wide title="Ubah resep racikan" success="Resep tersimpan." onClose={onClose} onSubmit={submit}>
      <QueryState query={recipeQuery}>
        <div className="space-y-4">
          <IngredientPicker onPick={addLine} />
          {lines.length === 0 && <p className="text-sm text-muted-foreground">Belum ada bahan. Cari dan tambahkan bahan di atas.</p>}
          {lines.length > 0 && (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="pb-1 font-medium">Bahan</th>
                  <th className="pb-1 font-medium">Qty / satuan dasar</th>
                  <th />
                </tr>
              </thead>
              <tbody className="divide-y">
                {lines.map((l, i) => (
                  <tr key={l.ingredientProductUnitId}>
                    <td className="py-2 pr-3 text-sm">{l.ingredientName}</td>
                    <td className="py-2 pr-3">
                      <TextInput
                        aria-label={`Qty bahan ${l.ingredientName}`}
                        value={l.qty}
                        onChange={(e) => setQty(i, e.target.value)}
                        className="w-24"
                        required
                      />
                    </td>
                    <td className="py-2">
                      <button type="button" className="text-danger hover:opacity-80" aria-label={`Hapus ${l.ingredientName}`} onClick={() => removeLine(i)}>
                        <Trash2 className="size-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </QueryState>
    </FormDialog>
  )
}
