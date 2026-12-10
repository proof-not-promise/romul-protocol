import { TxError, decodeError } from './errors.js'

export const send = async ({ signer, onStatus = () => {} }, contract, method, args, marginPercent = 120n) => {
  try {
    onStatus({ status: 'signing' })
    const values = typeof args === 'function' ? await args() : args
    const write = contract.connect(signer)[method]
    const gasLimit = ((await write.estimateGas(...values)) * marginPercent) / 100n
    const tx = await write(...values, { gasLimit })
    onStatus({ status: 'pending', hash: tx.hash })
    const receipt = await tx.wait()
    onStatus({ status: 'confirmed', hash: tx.hash, receipt })
    return receipt
  } catch (cause) {
    const error = new TxError(decodeError(cause), cause)
    onStatus({ status: 'failed', error })
    throw error
  }
}
