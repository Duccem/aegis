export type MailboxResponse = {
  id: string;
  mail: string;
  displayName: string;
  jobTitle: string;
  department: string;
};
export abstract class ProviderClient {
  abstract listMailboxes(tenantId: string): Promise<MailboxResponse[]>;
}

