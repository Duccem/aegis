import {
  ContainerBuilder,
  type Container,
  type DependencyIdentifiers,
  type Identifier,
  type Instance,
  type Newable,
} from "diod";

// TODO: check how we can pass to the container the env configuration

// class Perro {
//   public name: string = "";
// }
// const builder = new ContainerBuilder();
// builder.register(Perro).useInstance({ name: "pluton" });

export class ServiceContainer {
  private builder: ContainerBuilder;
  private container?: Container;

  constructor() {
    this.builder = new ContainerBuilder();
  }

  public getBuilder(): ContainerBuilder {
    return this.builder;
  }

  public build(): Container {
    return this.builder.build();
  }

  public registerUseCase<T, N extends Newable<T> = Newable<T>>(
    useCase: N,
    dependencies: DependencyIdentifiers<ConstructorParameters<N>>,
  ) {
    this.builder.registerAndUse(useCase).withDependencies(dependencies);
  }

  public registerAdapter<T>(identifier: Identifier<T>, instanceable: Newable<T>) {
    this.builder.register(identifier).use(instanceable);
  }

  public registerInstance<T>(identifier: Identifier<T>, instance: Instance<T>) {
    this.builder.register(identifier).useInstance(instance);
  }

  public getContainer() {
    if (!this.container) {
      return this.build();
    }

    return this.container;
  }
}
