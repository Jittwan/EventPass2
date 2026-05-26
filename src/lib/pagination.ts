import { paginationSchema, type PaginationInput } from "./validations";

export type PaginatedResult<T> = {
  data: T[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

export function parsePaginationParams(
  searchParams: URLSearchParams | Record<string, string | string[] | undefined>,
): PaginationInput {
  const raw =
    searchParams instanceof URLSearchParams
      ? Object.fromEntries(searchParams.entries())
      : Object.fromEntries(
          Object.entries(searchParams).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]),
        );
  return paginationSchema.parse(raw);
}

export function buildPaginatedResult<T>(
  data: T[],
  total: number,
  params: PaginationInput,
): PaginatedResult<T> {
  return {
    data,
    meta: {
      page: params.page,
      pageSize: params.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / params.pageSize)),
    },
  };
}

export function paginationSkipTake(params: PaginationInput) {
  return {
    skip: (params.page - 1) * params.pageSize,
    take: params.pageSize,
  };
}
