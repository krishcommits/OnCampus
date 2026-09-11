import { z } from 'zod';
import {
  IssueCategorySchema,
  CreateIssueCategorySchema,
  UpdateIssueCategorySchema,
  IssuePrioritySchema,
  CreateIssuePrioritySchema,
  UpdateIssuePrioritySchema,
  ValidateReportClassificationSchema,
  ValidatedReportClassificationResponseSchema,
} from '../schemas/taxonomy.js';

export type IssueCategory = z.infer<typeof IssueCategorySchema>;
export type CreateIssueCategoryRequest = z.infer<typeof CreateIssueCategorySchema>;
export type UpdateIssueCategoryRequest = z.infer<typeof UpdateIssueCategorySchema>;

export type IssuePriority = z.infer<typeof IssuePrioritySchema>;
export type CreateIssuePriorityRequest = z.infer<typeof CreateIssuePrioritySchema>;
export type UpdateIssuePriorityRequest = z.infer<typeof UpdateIssuePrioritySchema>;

export type ValidateReportClassificationRequest = z.infer<
  typeof ValidateReportClassificationSchema
>;
export type ValidatedReportClassificationResponse = z.infer<
  typeof ValidatedReportClassificationResponseSchema
>;
