import { describe, expect, it } from 'vitest'
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from './authSchemas'

describe('auth schemas', () => {
  describe('loginSchema', () => {
    it('validates valid credentials', () => {
      const result = loginSchema.safeParse({
        email: 'user@example.com',
        password: 'Password123',
      })
      expect(result.success).toBe(true)
    })

    it('rejects invalid email', () => {
      const result = loginSchema.safeParse({
        email: 'not-an-email',
        password: 'Password123',
      })
      expect(result.success).toBe(false)
    })
  })

  describe('registerSchema', () => {
    it('validates valid registration data', () => {
      const result = registerSchema.safeParse({
        name: 'Jane Doe',
        email: 'jane@example.com',
        role: 'client',
        password: 'Password123',
        password_confirmation: 'Password123',
      })
      expect(result.success).toBe(true)
    })

    it('rejects mismatched passwords', () => {
      const result = registerSchema.safeParse({
        name: 'Jane Doe',
        email: 'jane@example.com',
        role: 'client',
        password: 'Password123',
        password_confirmation: 'DifferentPassword1',
      })
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.issues[0]?.message).toBe('Passwords do not match.')
      }
    })

    it('requires password to have both letters and numbers', () => {
      const result = registerSchema.safeParse({
        name: 'Jane Doe',
        email: 'jane@example.com',
        role: 'client',
        password: 'onlyletters',
        password_confirmation: 'onlyletters',
      })
      expect(result.success).toBe(false)
    })
  })

  describe('updateProfileSchema', () => {
    it('validates name length requirements', () => {
      expect(updateProfileSchema.safeParse({ name: 'A' }).success).toBe(false)
      expect(updateProfileSchema.safeParse({ name: 'Valid Name' }).success).toBe(true)
    })
  })

  describe('changePasswordSchema', () => {
    it('validates password matching and strength', () => {
      const valid = changePasswordSchema.safeParse({
        current_password: 'OldPassword1',
        password: 'NewPassword123',
        password_confirmation: 'NewPassword123',
      })
      expect(valid.success).toBe(true)
    })
  })
})