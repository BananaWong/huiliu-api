/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

type CopyrightLinkProps = {
  className?: string
}

/**
 * The one link every surface keeps to the Copyright & licenses page
 * (`/copyright`), where the upstream attribution, the license and the source
 * of the running build are shown. Rendered by code on the public footer, the
 * sign-in frame and the account menu, so no site option can remove it.
 */
export function CopyrightLink(props: CopyrightLinkProps) {
  const { t } = useTranslation()

  return (
    <Link
      to='/copyright'
      className={cn(
        'underline decoration-current/30 underline-offset-4 transition-colors hover:decoration-current',
        props.className
      )}
    >
      {t('Copyright & licenses')}
    </Link>
  )
}
