import { Contract } from '@algorandfoundation/algorand-typescript'

export class CbpayContract extends Contract {
  hello(name: string): string {
    return `Hello, ${name}`
  }
}
