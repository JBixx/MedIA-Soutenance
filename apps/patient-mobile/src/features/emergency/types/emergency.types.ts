export interface EmergencyRequest {
  id: string;
  userId: string;
  location: {
    latitude: number;
    longitude: number;
  };
  status: 'pending' | 'dispatched' | 'arrived' | 'resolved';
  createdAt: Date;
}

export interface EmergencyContactItem {
  id: string;
  name: string;
  relation: string;
  phone: string;
  avatar: string;
}
