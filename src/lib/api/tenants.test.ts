import {
  commonLabel,
  tenantLabel,
  toLabelDraft,
  toLabelsPayload,
} from './tenants'

const hospital = { kind: 'HOSPITAL' }
const factory = { kind: 'FACTORY' }

describe('tenantLabel / commonLabel', () => {
  it('prefers the label profile, then the kind default, then a neutral word', () => {
    const custom = { kind: 'FACTORY', labels: { department: { th: 'ไลน์' } } }
    expect(tenantLabel(custom, 'department')).toBe('ไลน์')
    expect(tenantLabel(factory, 'tenant')).toBe('โรงงาน')
    expect(tenantLabel(undefined, 'tenant')).toBe('องค์กร')
  })

  it('uses the shared word, or a neutral one when tenants differ', () => {
    expect(commonLabel([hospital, hospital], 'department')).toBe('วอร์ด')
    expect(commonLabel([hospital, factory], 'tenant')).toBe('องค์กร')
    expect(commonLabel([hospital, factory], 'department')).toBe('แผนก')
    expect(commonLabel([], 'tenant')).toBe('องค์กร')
  })
})

describe('label form payload', () => {
  const saved = {
    kind: 'HOSPITAL',
    labels: {
      tenant: { th: 'โรงพยาบาล', en: 'Hospital' },
      department: { th: 'หอผู้ป่วย', en: 'Ward' },
    },
  }

  it('leaves default values blank and does not send them back', () => {
    const draft = toLabelDraft(saved)
    expect(draft.tenant).toEqual({ th: '', en: '' })
    expect(draft.department).toEqual({ th: 'หอผู้ป่วย', en: '' })
    expect(toLabelsPayload('HOSPITAL', draft)).toEqual({
      department: { th: 'หอผู้ป่วย', en: 'Ward' },
    })
  })

  it('resets everything when all fields are blank', () => {
    const blank = { th: ' ', en: '' }
    expect(
      toLabelsPayload('LAB', { tenant: blank, department: blank }),
    ).toEqual({})
  })
})
