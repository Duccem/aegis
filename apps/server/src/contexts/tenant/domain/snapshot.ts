import { Entity } from "@aegis/domain/entity";
import {
  DateValueObject,
  InvalidValueObjectError,
  NumberValueObject,
  StringValueObject,
  ValueObject,
} from "@aegis/domain/value-object";

export type RiskFactors = {
  /** Correos maliciosos recibidos en la ventana. */
  targetedCount?: number;
  /** Clicks en enlaces de amenazas reales. */
  realClicks?: number;
  /** Simulaciones en las que cayó (click, credenciales, adjunto, respuesta). */
  simulationFailures?: number;
  /** Simulaciones o amenazas reales que reportó: baja el riesgo. */
  reportsSubmitted?: number;
  /** Inicios de sesión con riskFlags. */
  signInAnomalies?: number;
  /** Trainings completados en la ventana: baja el riesgo. */
  trainingsCompleted?: number;
  isVip?: boolean;
};

export type SnapshotPrimitives = {
  id: string;
  mailboxId: string;
  score: number;
  factors: RiskFactors;
  modelVersion: string;
  windowDays: number;
  computedAt: Date;
};

export class SnapshotId extends StringValueObject {}
export class SnapshotMailboxId extends StringValueObject {}
export class SnapshotScore extends NumberValueObject {}
export class SnapshotModelVersion extends StringValueObject {}
export class SnapshotWindowDays extends NumberValueObject {}
export class SnapshotComputedAt extends DateValueObject {}
export class SnapshotRiskFactors extends ValueObject<RiskFactors> {
  equals(vo?: ValueObject<RiskFactors> | undefined): boolean {
    if (!vo) return false;
    return (
      this.value.isVip === vo.value.isVip &&
      this.value.realClicks === vo.value.realClicks &&
      this.value.reportsSubmitted === vo.value.reportsSubmitted &&
      this.value.signInAnomalies === vo.value.signInAnomalies &&
      this.value.simulationFailures === vo.value.simulationFailures &&
      this.value.targetedCount === vo.value.targetedCount &&
      this.value.trainingsCompleted === vo.value.trainingsCompleted
    );
  }
  toString(): string {
    return JSON.stringify(this.value);
  }

  validate(value: RiskFactors): void {
    if (!value) {
      throw new InvalidValueObjectError("Value must exist");
    }
  }
}

export class Snapshot extends Entity {
  constructor(
    id: SnapshotId,
    public mailboxId: SnapshotMailboxId,
    public score: SnapshotScore,
    public factors: SnapshotRiskFactors,
    public modelVerson: SnapshotModelVersion,
    public windowDays: SnapshotWindowDays,
    public computedAt: SnapshotComputedAt,
  ) {
    super(id);
  }

  static create(
    id: string,
    mailboxId: string,
    score: number,
    factors: RiskFactors,
    modelVersion: string,
    windowDays: number,
    computedAt: Date,
  ): Snapshot {
    return new Snapshot(
      SnapshotId.fromString(id),
      SnapshotMailboxId.fromString(mailboxId),
      SnapshotScore.fromValue(score),
      new SnapshotRiskFactors(factors),
      SnapshotModelVersion.fromString(modelVersion),
      SnapshotWindowDays.fromValue(windowDays),
      SnapshotComputedAt.fromDate(computedAt),
    );
  }
}

export class SnapshotMapper {
  static toPrimitives(snapshot: Snapshot): SnapshotPrimitives {
    return {
      id: snapshot.id.value,
      mailboxId: snapshot.mailboxId.value,
      score: snapshot.score.value,
      factors: snapshot.factors.value,
      modelVersion: snapshot.modelVerson.value,
      windowDays: snapshot.windowDays.value,
      computedAt: snapshot.computedAt.value,
    };
  }

  static fromPrimitives(primitives: SnapshotPrimitives): Snapshot {
    return new Snapshot(
      SnapshotId.fromString(primitives.id),
      SnapshotMailboxId.fromString(primitives.mailboxId),
      SnapshotScore.fromValue(primitives.score),
      new SnapshotRiskFactors(primitives.factors),
      SnapshotModelVersion.fromString(primitives.modelVersion),
      SnapshotWindowDays.fromValue(primitives.windowDays),
      SnapshotComputedAt.fromDate(primitives.computedAt),
    );
  }
}

