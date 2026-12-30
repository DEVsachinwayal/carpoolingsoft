// Vehicles: only admin-approved ones may publish rides.
export const vehicles = [
  { id: 'v1', ownerId: 'u1', type: 'car', name: 'Maruti Swift', number: 'MH 12 AB 3456', seats: 4, approved: true, photo: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=800&q=60', color: 'Silver' },
  { id: 'v2', ownerId: 'u1', type: 'bike', name: 'Honda Activa', number: 'MH 14 XY 8890', seats: 1, approved: true, photo: 'https://images.unsplash.com/photo-1558980664-10e7170b5df9?auto=format&fit=crop&w=800&q=60', color: 'Black' },
  { id: 'v3', ownerId: 'u3', type: 'car', name: 'Hyundai Creta', number: 'MH 01 CD 7788', seats: 4, approved: true, photo: 'https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=800&q=60', color: 'White' },
  { id: 'v4', ownerId: 'u4', type: 'bike', name: 'Royal Enfield Classic 350', number: 'MH 12 KL 1122', seats: 1, approved: true, photo: 'https://images.unsplash.com/photo-1558981403-c5f989fb0ff9?auto=format&fit=crop&w=800&q=60', color: 'Gunmetal' },
  { id: 'v5', ownerId: 'u3', type: 'car', name: 'Tata Nexon', number: 'MH 43 EF 9012', seats: 4, approved: false, photo: 'https://images.unsplash.com/photo-1583121274602-3e2820c69888?auto=format&fit=crop&w=800&q=60', color: 'Blue' },
  { id: 'v6', ownerId: 'u4', type: 'car', name: 'Mahindra XUV500', number: 'MH 12 GH 4433', seats: 6, approved: false, photo: 'https://images.unsplash.com/photo-1519641471654-76ce0107a1b4?auto=format&fit=crop&w=800&q=60', color: 'Red' },
]

// Documents: licence, RC and insurance, checked by admin.
export const documents = [
  { id: 'd1', userId: 'u1', type: 'licence', number: 'MH1220190001234', status: 'verified', reason: null },
  { id: 'd2', userId: 'u1', type: 'rc', number: 'MH12AB3456', status: 'verified', reason: null },
  { id: 'd3', userId: 'u1', type: 'insurance', number: 'INS/2025/90901', status: 'pending', reason: null },
  { id: 'd4', userId: 'u3', type: 'licence', number: 'MH0120180005566', status: 'verified', reason: null },
  { id: 'd5', userId: 'u3', type: 'insurance', number: 'INS/2025/43441', status: 'pending', reason: null },
  { id: 'd6', userId: 'u4', type: 'licence', number: 'MH1220200007788', status: 'rejected', reason: 'Photo was not readable. Please upload again.' },
  { id: 'd7', userId: 'u5', type: 'licence', number: 'MH1220230009900', status: 'pending', reason: null },
]
