import { Entity } from "@aegis/domain/entity";
import { DateValueObject, NumberValueObject, StringValueObject } from "@aegis/domain/value-object";
export type MailboxCursorPrimitives = {
  id: string;
  mailboxId: string;
  folder: string;
  cursor: string;
  lastSyncedAt: Date;
  lastSyncRecoveredCount: number;
  createdAt: Date;
  updatedAt: Date;
};

export class MailboxCursorId extends StringValueObject {}
export class MailboxCursorMailboxId extends StringValueObject {}
export class MailboxCursorFolder extends StringValueObject {}
export class MailboxCursorCursor extends StringValueObject {}
export class MailboxCursorLastSyncedAt extends DateValueObject {}
export class MailboxCursorLastSyncRecoveredCount extends NumberValueObject {}
export class MailboxCursorCreatedAt extends DateValueObject {}
export class MailboxCursorUpdatedAt extends DateValueObject {}
export class MailboxCursor extends Entity {
  constructor(
    id: MailboxCursorId,
    public mailboxId: MailboxCursorMailboxId,
    public folder: MailboxCursorFolder,
    public cursor: MailboxCursorCursor,
    public lastSyncedAt: MailboxCursorLastSyncedAt,
    public lastSyncRecoveredCount: MailboxCursorLastSyncRecoveredCount,
    public createdAt: MailboxCursorCreatedAt,
    public updatedAt: MailboxCursorUpdatedAt,
  ) {
    super(id);
  }

  static create(
    id: string,
    mailboxId: string,
    folder: string,
    cursor: string,
    lastSyncedAt: Date,
    recoveredCount: number,
    now: Date,
  ): MailboxCursor {
    return new MailboxCursor(
      MailboxCursorId.fromString(id),
      MailboxCursorMailboxId.fromString(mailboxId),
      MailboxCursorFolder.fromString(folder),
      MailboxCursorCursor.fromString(cursor),
      MailboxCursorLastSyncedAt.fromDate(lastSyncedAt),
      MailboxCursorLastSyncRecoveredCount.fromValue(recoveredCount),
      MailboxCursorCreatedAt.fromDate(now),
      MailboxCursorUpdatedAt.fromDate(now),
    );
  }
}

export class MailboxCursorMapper {
  static toPrimitives(cursor: MailboxCursor): MailboxCursorPrimitives {
    return {
      id: cursor.id.value,
      mailboxId: cursor.mailboxId.value,
      folder: cursor.folder.value,
      cursor: cursor.cursor.value,
      lastSyncedAt: cursor.lastSyncedAt.value,
      lastSyncRecoveredCount: cursor.lastSyncRecoveredCount.value,
      createdAt: cursor.createdAt.value,
      updatedAt: cursor.updatedAt.value,
    };
  }

  static fromPrimitives(cursor: MailboxCursorPrimitives): MailboxCursor {
    return new MailboxCursor(
      MailboxCursorId.fromString(cursor.id),
      MailboxCursorMailboxId.fromString(cursor.mailboxId),
      MailboxCursorFolder.fromString(cursor.folder),
      MailboxCursorCursor.fromString(cursor.cursor),
      MailboxCursorLastSyncedAt.fromDate(cursor.lastSyncedAt),
      MailboxCursorLastSyncRecoveredCount.fromValue(cursor.lastSyncRecoveredCount),
      MailboxCursorCreatedAt.fromDate(cursor.createdAt),
      MailboxCursorUpdatedAt.fromDate(cursor.updatedAt),
    );
  }
}
