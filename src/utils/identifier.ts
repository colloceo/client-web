export function resourceIdentifier(resource?: { id?: string; uuid?: string; public_id?: string } | null): string | undefined {
  return resource?.uuid ?? resource?.public_id ?? resource?.id;
}
