export interface LoginResponse {
  code: number
  token: string
  user: {
    id: number
    username: string
  }
}
