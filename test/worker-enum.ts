import { runAsWorker } from 'synckit'

enum Values {
  One = 1,
}

runAsWorker((value: number) => value + Values.One)
