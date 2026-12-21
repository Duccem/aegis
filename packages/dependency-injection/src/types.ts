import type { Identifier, Newable, Instance } from "diod";

export type InstanceDependencies = {
  identifier: Identifier<unknown>;
  instanceable: Instance<unknown>;
};

export type ServicesDependencies = {
  identifier: Identifier<unknown>;
  instanceable: Newable<unknown> | Instance<unknown>;
};

export type UseCaseDependencies = {
  useCase: Newable<unknown>;
};

