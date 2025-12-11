import { ulid } from 'ulid';

export function generateEventId(): string {
  return ulid();
}

export function generateRegistrationId(): string {
  return ulid();
}
