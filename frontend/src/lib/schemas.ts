import { z } from "zod";

export const usernameSchema = z
  .string()
  .trim()
  .min(3, "At least 3 characters")
  .max(30, "At most 30 characters")
  .regex(/^[a-zA-Z0-9_.-]+$/, "Only letters, numbers, dots, dashes and underscores");

export const emailSchema = z.string().trim().email("Enter a valid email address").max(254);
export const passwordSchema = z.string().min(8, "At least 8 characters").max(128);

export const loginSchema = z.object({
  email: z.string().trim().min(1, "Enter your email").email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});
export type LoginValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    email: emailSchema,
    username: usernameSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });
export type RegisterValues = z.infer<typeof registerSchema>;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `At most ${max} characters`)
    .optional()
    .transform((v) => (v ? v : null));

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(60, "At most 60 characters"),
  description: optionalText(300),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .nullable()
    .optional(),
});
export type CategoryValues = z.infer<typeof categorySchema>;

export const itemSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80, "At most 80 characters"),
  description: optionalText(1000),
});
export type ItemValues = z.infer<typeof itemSchema>;

export const reviewSchema = z.object({
  rating: z.number().int().min(0).max(100),
  comment: optionalText(2000),
});
export type ReviewValues = z.infer<typeof reviewSchema>;

export const profileSchema = z.object({ email: emailSchema, username: usernameSchema });
export type ProfileValues = z.infer<typeof profileSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
