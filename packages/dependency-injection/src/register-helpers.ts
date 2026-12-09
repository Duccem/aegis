import type { ContainerBuilder, Identifier, Newable } from "diod";

export const registerRepository = <T>(
  token: Identifier<T>,
  instance: Newable<T>,
  builder: ContainerBuilder,
) => {
  builder.register(token).use(instance);
};

export const registerUseCase = <T>(
  useCase: Newable<T>,
  builder: ContainerBuilder,
) => {
  builder.registerAndUse(useCase);
};

export const initializeContainer = (_builder: ContainerBuilder): void => {};

