/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import { cn } from '@/lib/utils'

type SignalLoaderProps = {
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

/**
 * Waiting, drawn as a signal travelling along a short line between two
 * sockets. Decoration only: the text next to it says what is loading.
 */
export function SignalLoader(props: SignalLoaderProps) {
  return (
    <span
      className={cn('relay-signal-loader', props.className)}
      data-size={props.size ?? 'md'}
      aria-hidden='true'
    />
  )
}
