import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type InsertPreset } from "@shared/routes";

// GET /api/presets
export function usePresets() {
  return useQuery({
    queryKey: [api.presets.list.path],
    queryFn: async () => {
      const res = await fetch(api.presets.list.path, { credentials: "include" });
      if (!res.ok) throw new Error('Failed to fetch presets');
      return api.presets.list.responses[200].parse(await res.json());
    },
  });
}

// POST /api/presets
export function useCreatePreset() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertPreset) => {
      const res = await fetch(api.presets.create.path, {
        method: api.presets.create.method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 400) {
          const error = api.presets.create.responses[400].parse(await res.json());
          throw new Error(error.message);
        }
        throw new Error('Failed to create preset');
      }
      return api.presets.create.responses[201].parse(await res.json());
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.presets.list.path] }),
  });
}

// DELETE /api/presets/:id
export function useDeletePreset() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.presets.delete.path, { id });
      const res = await fetch(url, { method: api.presets.delete.method, credentials: "include" });
      if (!res.ok) throw new Error('Failed to delete preset');
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.presets.list.path] }),
  });
}
