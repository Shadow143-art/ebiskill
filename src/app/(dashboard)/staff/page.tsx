'use client';

import { Box, Typography, TextField, Grid, InputAdornment, Button, CircularProgress, Alert } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import { useState, useEffect } from 'react';
import UserCard from '@/components/cards/UserCard';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

export default function StaffDashboard() {
  const [query, setQuery] = useState('');
  const [department, setDepartment] = useState('');
  const [skill, setSkill] = useState('');
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClient();
  const router = useRouter();

  // Load students and their connection status
  const searchUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      let queryBuilder = supabase
        .from('profiles')
        .select('*')
        .eq('role', 'student')
        .eq('is_profile_completed', true);

      if (query) {
        queryBuilder = queryBuilder.ilike('full_name', `%${query}%`);
      }
      if (department) {
        queryBuilder = queryBuilder.ilike('department', `%${department}%`);
      }
      if (skill) {
        queryBuilder = queryBuilder.contains('skills', [skill]);
      }

      const { data: profiles, error: searchError } = await queryBuilder.limit(20);
      if (searchError) throw searchError;

      // Fetch connections for the current staff member
      const { data: connections, error: connError } = await supabase
        .from('connections')
        .select('receiver_id, status')
        .eq('requester_id', user.id);

      if (connError) throw connError;

      // Map connection status to profiles
      const formattedData = (profiles as any[]).map((u: any) => {
        const conn = connections?.find((c: any) => c.receiver_id === u.id);
        return { 
          ...u, 
          connectionStatus: conn ? conn.status : 'none' 
        };
      });
      
      setUsers(formattedData || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    searchUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleConnect = async (studentId: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('connections')
        .insert({
          requester_id: user.id,
          receiver_id: studentId,
          status: 'pending'
        });

      if (error) throw error;
      
      // Update local state to show pending
      setUsers(prev => prev.map(u => 
        u.id === studentId ? { ...u, connectionStatus: 'pending' } : u
      ));
    } catch (err: any) {
      console.error('Error connecting:', err);
      alert('Failed to send connection request');
    }
  };

  const handleMessage = (userId: string) => {
    router.push(`/messages?user=${userId}`);
  };

  const handleSearchClick = () => {
    searchUsers();
  };

  return (
    <Box sx={{ maxWidth: 1000, mx: 'auto' }}>
      <Typography variant="h5" fontWeight="bold" gutterBottom color="primary">
        Staff Dashboard
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        Search and discover student profiles.
      </Typography>

      <Box sx={{ mb: 4, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        <TextField
          label="Search by Name"
          variant="outlined"
          size="small"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          sx={{ flexGrow: 1, minWidth: 200 }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon />
              </InputAdornment>
            ),
          }}
        />
        <TextField
          label="Department"
          variant="outlined"
          size="small"
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          sx={{ minWidth: 200 }}
        />
        <TextField
          label="Filter by Skill"
          variant="outlined"
          size="small"
          value={skill}
          onChange={(e) => setSkill(e.target.value)}
          sx={{ minWidth: 200 }}
        />
        <Button variant="contained" color="primary" onClick={handleSearchClick}>
          Search
        </Button>
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}><CircularProgress /></Box>
      ) : error ? (
        <Alert severity="error">{error}</Alert>
      ) : (
        <Grid container spacing={3}>
          {users.map(user => (
            <Grid size={{ xs: 12, md: 6 }} key={user.id}>
              <UserCard 
                user={user} 
                connectionStatus={user.connectionStatus}
                onConnect={handleConnect}
                onMessage={handleMessage}
                onViewProfile={(userId) => router.push(`/staff/student/${userId}`)}
              />
            </Grid>
          ))}
          {users.length === 0 && (
            <Grid size={{ xs: 12 }}>
              <Typography variant="body1" align="center" color="text.secondary" sx={{ mt: 4 }}>
                No students match your search criteria.
              </Typography>
            </Grid>
          )}
        </Grid>
      )}
    </Box>
  );
}
