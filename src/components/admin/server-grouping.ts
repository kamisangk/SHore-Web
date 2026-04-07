export function normalizeGroupName(value: string | null | undefined) {
  return (value ?? '').trim()
}

export function buildGroupOptionItems(groups: Array<string | null | undefined>) {
  return Array.from(new Set(groups.map((item) => normalizeGroupName(item)).filter(Boolean)))
    .sort(compareGroupName)
    .map((item) => ({
      label: item,
      value: item,
    }))
}

export function buildGroupTabs<T extends { groupName?: string | null }>(items: T[]) {
  const groups = Array.from(
    new Set(
      items
        .map((item) => normalizeGroupName(item.groupName))
        .filter((item) => item.length > 0),
    ),
  ).sort(compareGroupName)

  return ['ALL', ...groups]
}

export function filterGroupOptions(groups: Array<string | null | undefined>, keyword: string | null | undefined) {
  const normalizedKeyword = normalizeGroupName(keyword).toLocaleLowerCase('zh-CN')
  const options = buildGroupOptionItems(groups)

  if (!normalizedKeyword) {
    return options
  }

  return options.filter((item) => item.value.toLocaleLowerCase('zh-CN').includes(normalizedKeyword))
}

export function hasExactGroupMatch(groups: Array<string | null | undefined>, keyword: string | null | undefined) {
  const normalizedKeyword = normalizeGroupName(keyword)
  if (!normalizedKeyword) {
    return false
  }

  return buildGroupOptionItems(groups).some((item) => item.value === normalizedKeyword)
}

export function resolveGroupNameForSubmit(groupName: string | null | undefined) {
  return normalizeGroupName(groupName)
}

export function filterByGroup<T extends { groupName?: string | null }>(items: T[], activeGroup: string) {
  if (activeGroup === 'ALL') {
    return items
  }

  return items.filter((item) => normalizeGroupName(item.groupName) === activeGroup)
}

export function averageOf(values: number[]) {
  if (values.length === 0) {
    return 0
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length
}

function compareGroupName(left: string, right: string) {
  const leftIsAscii = /^[\x00-\x7F]/.test(left)
  const rightIsAscii = /^[\x00-\x7F]/.test(right)

  if (leftIsAscii !== rightIsAscii) {
    return leftIsAscii ? -1 : 1
  }

  return left.localeCompare(right, 'zh-CN')
}
