import { useQuery } from '@tanstack/react-query';
import { fetchHealth } from '../api/health.js';

export function useHealth() {
  return useQuery({ queryKey: ['health'], queryFn: fetchHealth });
}
