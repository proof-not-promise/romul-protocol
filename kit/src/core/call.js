export const shape = (value, param) => {
  if (param.isTuple()) return Object.fromEntries(param.components.map((p, i) => [p.name, shape(value[i], p)]))
  if (param.isArray()) return [...value].map((item) => shape(item, param.arrayChildren))
  return value
}

export const named = (params, values) => Object.fromEntries(params.map((param, i) => [param.name || String(i), shape(values[i], param)]))

export const call = async (contract, name, ...args) => {
  const { outputs } = contract.interface.getFunction(name)
  const result = await contract[name](...args)
  if (outputs.length === 1) return shape(result, outputs[0])
  return named(outputs, result)
}
