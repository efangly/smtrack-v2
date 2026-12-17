import { firmwaresFor, versionFromFilename } from './firmware'

it('reads the version out of a release file name', () => {
  expect(versionFromFilename('mCOLD_0.7.0-dev.75.bin')).toBe('0.7.0-dev.75')
  expect(versionFromFilename('firmware.bin')).toBe('')
})

it('offers general releases and only the own hotfix', () => {
  const base = { filename: 'f.bin', version: '1', sha256: '', uploaded_at: '' }
  const list = [
    { ...base, id: 1 },
    { ...base, id: 2, sn: 'A' },
    { ...base, id: 3, sn: 'B' },
    { ...base, id: 4, sn: 'A', retired: true },
  ]
  expect(firmwaresFor('A', list).map((item) => item.id)).toEqual([1, 2])
})
