import { resolveGroupNameForSubmit } from './server-grouping'

export const singleInputGroupName = resolveGroupNameForSubmit('  新分组  ')

// @ts-expect-error 开发阶段不再兼容旧的“双输入框”签名
resolveGroupNameForSubmit('已有分组', '自定义分组')
