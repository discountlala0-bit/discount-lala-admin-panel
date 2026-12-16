import client from './client'

export const getAllCoupons = (params) => client.get('/api/coupons/admin/all', { params })
export const getRedeemedCoupons = (params) =>
  client.get('/api/coupons/admin/all', { params: { status: 'redeemed', ...params } })
export const getCouponDetails = (id) => client.get(`/api/coupons/admin/${id}`)
export const createCoupon = (data) => client.post('/api/coupons/admin/create', data)
export const updateCoupon = (id, data) => client.put(`/api/coupons/admin/${id}`, data)
