import { ContainerBuilder, type Container, type Newable } from "diod";
import type { InstanceDependencies, ServicesDependencies } from "./types";

export class ServiceContainer {
  private builder: ContainerBuilder;
  private container?: Container;

  constructor() {
    this.builder = new ContainerBuilder();
  }

  public initialize(initials: InstanceDependencies[]): void {
    for (const initial of initials) {
      this.builder
        .register(initial.identifier)
        .useInstance(initial.instanceable);
    }
  }

  public registerAdapter(adapters: ServicesDependencies[]): void {
    for (const adapter of adapters) {
      this.builder.register(adapter.identifier).use(adapter.instanceable);
    }
  }

  public registerUseCase<T>(useCase: Newable<T>): void {
    this.builder.registerAndUse(useCase);
  }

  public build(): Container {
    return this.builder.build();
  }

  public getContainer() {
    if (!this.container) {
      return this.build();
    }

    return this.container;
  }
}
