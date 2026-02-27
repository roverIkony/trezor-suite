// TODO: https://github.com/trezor/trezor-suite/issues/4786
export type UnionToIntersection<U> = (U extends any ? (k: U) => void : never) extends (
    k: infer I,
) => void
    ? I
    : never;

export type MessageFactoryFn<Group, Event> = UnionToIntersection<
    Event extends { type: string }
        ? Event extends { payload: any }
            ? (
                  type: Event['type'],
                  payload: Event['payload'],
                  requestId?: number,
              ) => { event: Group; type: Event['type']; payload: Event['payload']; requestId?: number; }
            : (
                  type: Event['type'],
                  payload?: undefined,
                  requestId?: number,
              ) => { event: Group; type: Event['type']; payload: undefined; requestId?: number; }
        : never
>;
