import { queryOptions } from "@tanstack/react-query";
import { listDevices, listWarnings } from "./wildguard.functions";

export const devicesQuery = queryOptions({
  queryKey: ["devices"],
  queryFn: () => listDevices(),
});

export const warningsQuery = (limit = 100) =>
  queryOptions({
    queryKey: ["warnings", limit],
    queryFn: () => listWarnings({ data: { limit } }),
  });
