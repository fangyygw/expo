import { ExpoLogBoxOverlay } from '@expo-rnoh/log-box';

@Component
export struct ExpoErrors {
  @Prop devServerOrigin: string = '';

  build() {
    ExpoLogBoxOverlay({ devServerOrigin: this.devServerOrigin })
  }
}
