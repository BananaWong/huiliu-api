/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import { createFileRoute } from '@tanstack/react-router'

import { CopyrightPage } from '@/huiliu/copyright-page'

export const Route = createFileRoute('/copyright/')({
  component: CopyrightPage,
})
