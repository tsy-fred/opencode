export default {
  id: "slow-location-wait-test",
  async setup() {
    await Bun.sleep(750)
  },
}
