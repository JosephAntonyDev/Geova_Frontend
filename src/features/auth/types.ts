export interface User {
  id: string
  username: string
  firstName: string
  lastName: string
  email: string
}

export interface Credentials {
  email: string
  password: string
}

export type RegisterInput = Omit<User, 'id'> & { password: string }
export type ProfileInput = Pick<User, 'firstName' | 'lastName' | 'email'>
