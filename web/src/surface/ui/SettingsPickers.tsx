import { useQuery } from '@tanstack/react-query'
import type { SettingsPatch } from '@opencomputer/sdk/computer'
import { Select } from '@/components/form'
import { cn } from '@/lib/utils'
import { useSurface } from '../hooks'
import { oneLayer } from './one-layer'

// The model and effort a session is started with or changed to, from the
// computer's capabilities. `onChange` gets the one field changed. No mode is
// offered: a session runs in the server's default one.

const PICKER =
  'text-muted-foreground hover:bg-hover hover:text-foreground h-7 w-auto shrink-0 border-transparent px-2 text-xs whitespace-nowrap'

export function SettingsPickers({
  value,
  onChange,
}: {
  value: SettingsPatch
  onChange: (patch: SettingsPatch) => void
}) {
  const surface = useSurface()
  const { data: caps, isError } = useQuery({
    queryKey: ['surface', surface.me, 'capabilities'],
    queryFn: () => surface.capabilities(),
    staleTime: 5 * 60_000,
  })
  // The row keeps its height while the capabilities load, so the composer does not jump.
  if (!caps) return isError ? null : <div className="h-7" aria-hidden />
  const model =
    caps.models.find((m) => m.id === value.model) ??
    caps.models.find((m) => m.default) ??
    caps.models[0]
  return (
    <div className="flex min-w-0 flex-nowrap items-center gap-0.5 overflow-x-auto [scrollbar-width:none] @max-[360px]:flex-wrap">
      {caps.models.length > 1 && (
        <Select
          value={model?.id ?? ''}
          ariaLabel="Model"
          title="Choose AI model"
          onValueChange={(m) => {
            const next = caps.models.find((x) => x.id === m)
            // An effort the new model does not take is dropped, or a start is refused.
            const keep = !value.effort || !!next?.efforts.includes(value.effort)
            onChange(keep ? { model: m } : { model: m, effort: undefined })
          }}
          options={caps.models.map((m) => ({ value: m.id, label: m.name }))}
          className={cn(PICKER, 'max-w-40')}
          onEscapeKeyDown={oneLayer}
        />
      )}
      {model && model.efforts.length > 1 && (
        <Select
          // Unset runs at the computer's default (DEFAULT_EFFORT in computer/src/tiers.ts).
          value={
            value.effort ??
            (model.efforts.includes('medium') ? 'medium' : model.efforts[0])
          }
          ariaLabel="Reasoning effort"
          title="Reasoning effort"
          onValueChange={(e) => onChange({ effort: e })}
          options={model.efforts.map((e) => ({
            value: e,
            label: `Effort: ${e.charAt(0).toUpperCase()}${e.slice(1)}`,
          }))}
          className={PICKER}
          onEscapeKeyDown={oneLayer}
        />
      )}
    </div>
  )
}
