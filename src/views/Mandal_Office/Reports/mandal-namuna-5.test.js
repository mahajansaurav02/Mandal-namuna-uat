import { aggregateForm3RowsBySajja } from './mandal-namuna-5'

jest.mock('src/api/api', () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn() },
}))

describe('aggregateForm3RowsBySajja', () => {
  it('totals numeric fields across villages and keeps separate sajjas', () => {
    const villageMetadata = new Map([
      ['village-1', { sajjaCode: 'sajja-1', sajjaName: 'Sajja One' }],
      ['village-2', { sajjaCode: 'sajja-1', sajjaName: 'Sajja One' }],
      ['village-3', { sajjaCode: 'sajja-2', sajjaName: 'Sajja Two' }],
    ])

    const result = aggregateForm3RowsBySajja(
      [
        { ccode: 'village-1', netCultiAreaH: '125', totalArea: '150', assessment: '20' },
        { ccode: 'village-2', netCultiAreaH: '75', totalArea: '90', assessment: '5' },
        { ccode: 'village-3', netCultiAreaH: '30', totalArea: '30', assessment: '2' },
      ],
      villageMetadata,
    )

    expect(result).toHaveLength(2)
    expect(result[0]).toMatchObject({
      sajjaName: 'Sajja One',
      villageName: '',
      netCultiAreaH: 200,
      totalArea: 240,
      assessment: 25,
    })
    expect(result[1]).toMatchObject({
      sajjaName: 'Sajja Two',
      netCultiAreaH: 30,
      totalArea: 30,
      assessment: 2,
    })
  })

  it('rejects non-numeric values in fields that must be totalled', () => {
    expect(() =>
      aggregateForm3RowsBySajja(
        [{ sajjaCode: 'sajja-1', netCultiAreaH: 'not-a-number' }],
        new Map(),
      ),
    ).toThrow('Invalid numeric value in Form 3 summary field "netCultiAreaH"')
  })
})
