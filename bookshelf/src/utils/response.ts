import type { PaginationMeta } from '../types/index.js';

export function successResponse<T>(data: T) {
  return { data };
}

export function paginatedResponse<T>(data: T[], meta: PaginationMeta) {
  return { data, meta };
}

export function buildPaginationMeta(total: number, page: number, perPage: number): PaginationMeta {
  return {
    page,
    per_page: perPage,
    total_items: total,
    total_pages: Math.ceil(total / perPage),
  };
}
