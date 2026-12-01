/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import { useLocation, useNavigate, useRouter } from '@tanstack/react-router'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { LooseCable } from '@/huiliu/cable/loose-cable'
import { FaultPage } from '@/huiliu/fault-page'

export function NotFoundError() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { history } = useRouter()
  const pathname = useLocation({ select: (location) => location.pathname })
  const goHome = useCallback(() => {
    void navigate({ to: '/' })
  }, [navigate])

  return (
    <FaultPage
      code={404}
      title={t('This address is not connected to a page')}
      detail={t(
        'The link may be mistyped, or the page has moved. Drag the plug to Home, or use the buttons.'
      )}
      actions={
        <>
          <Button size='lg' className='relay-start' onClick={goHome}>
            {t('Back to Home')}
          </Button>
          <Button size='lg' variant='outline' onClick={() => history.go(-1)}>
            {t('Go Back')}
          </Button>
        </>
      }
      scene={<LooseCable from={pathname} home={t('Home')} onPlugged={goHome} />}
    />
  )
}
