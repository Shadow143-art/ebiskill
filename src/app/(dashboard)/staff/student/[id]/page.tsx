'use client';

import { Box, Card, Typography, Avatar, Chip, Button, Divider, Paper, Stack, Grid, CircularProgress, Alert } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import LocalPhoneIcon from '@mui/icons-material/LocalPhone';
import BusinessIcon from '@mui/icons-material/Business';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import ChatIcon from '@mui/icons-material/Chat';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter, useParams } from 'next/navigation';

export default function StudentProfilePage() {
  const params = useParams();
  const id = params?.id as string;
  const router = useRouter();
  const supabase = createClient();

  const [student, setStudent] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchStudent() {
      try {
        const { data, error: fetchError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', id)
          .single();

        if (fetchError) throw fetchError;
        setStudent(data);
      } catch (err: any) {
        setError(err.message || 'Could not fetch student data.');
      } finally {
        setLoading(false);
      }
    }
    
    if (id) {
      fetchStudent();
    }
  }, [id, supabase]);

  if (loading) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}><CircularProgress /></Box>;
  }

  if (error || !student) {
    return (
      <Box sx={{ maxWidth: 800, mx: 'auto', mt: 4 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => router.back()} sx={{ mb: 2 }}>Back</Button>
        <Alert severity="error">{error || 'Student not found.'}</Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 900, mx: 'auto', mb: 8 }}>
      <Button startIcon={<ArrowBackIcon />} onClick={() => router.back()} sx={{ mb: 3 }}>
        Back to Directory
      </Button>

      <Card sx={{ p: { xs: 3, md: 5 }, borderRadius: 3, boxShadow: 3 }}>
        <Grid container spacing={4}>
          <Grid size={{ xs: 12, md: 4 }} sx={{ textAlign: 'center' }}>
            <Avatar 
              src={student.photo_url} 
              sx={{ width: 150, height: 150, mx: 'auto', mb: 2, border: '4px solid #fff', boxShadow: 2 }}
              alt={student.full_name}
            />
            <Typography variant="h5" fontWeight="bold">
              {student.full_name || 'Unnamed Student'}
            </Typography>
            <Typography variant="body1" color="text.secondary" gutterBottom>
              {student.department || 'No Department'} {student.year && `• ${student.year}`}
            </Typography>
            
            <Button 
                variant="contained" 
                startIcon={<ChatIcon />} 
                fullWidth 
                sx={{ mt: 2, borderRadius: 8 }}
                onClick={() => router.push(`/messages?user=${student.id}`)}
            >
                Message
            </Button>
            
            {student.phone && (
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', mt: 3, color: 'text.secondary' }}>
                <LocalPhoneIcon fontSize="small" sx={{ mr: 1 }} />
                <Typography variant="body2">{student.phone}</Typography>
              </Box>
            )}
          </Grid>

          <Grid size={{ xs: 12, md: 8 }}>
            <Box sx={{ mb: 4 }}>
              <Typography variant="h6" fontWeight="bold" gutterBottom>About</Typography>
              <Typography variant="body1" color="text.secondary">
                {student.bio || 'This student hasn\'t added a bio yet.'}
              </Typography>
            </Box>

            <Box sx={{ mb: 4 }}>
              <Typography variant="h6" fontWeight="bold" gutterBottom>Skills</Typography>
              {student.skills && student.skills.length > 0 ? (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {student.skills.map((skill: string) => (
                    <Chip key={skill} label={skill} color="primary" variant="outlined" />
                  ))}
                </Box>
              ) : (
                <Typography variant="body2" color="text.secondary">No skills listed.</Typography>
              )}
            </Box>

            {student.education && (
              <Box sx={{ mb: 4 }}>
                <Typography variant="h6" fontWeight="bold" gutterBottom>Education</Typography>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <BusinessIcon color="action" sx={{ mr: 2 }} />
                  <Typography variant="body1">{student.education}</Typography>
                </Box>
              </Box>
            )}

            <Divider sx={{ my: 4 }} />

            <Box sx={{ mb: 4 }}>
              <Typography variant="h6" fontWeight="bold" gutterBottom>Certificates</Typography>
              {student.certificates && student.certificates.length > 0 ? (
                <Grid container spacing={2}>
                  {student.certificates.map((cert: any, idx: number) => (
                    <Grid size={{ xs: 12, sm: 6 }} key={idx}>
                      <Paper variant="outlined" sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
                        <InsertDriveFileIcon color="primary" />
                        <Box>
                          <Typography variant="subtitle2" fontWeight="bold">{cert.title}</Typography>
                          {cert.fileUrl && (
                            <Typography variant="caption" color="primary" component="a" href={cert.fileUrl} target="_blank" rel="noopener noreferrer" sx={{ textDecoration: 'none' }}>
                              View Document
                            </Typography>
                          )}
                        </Box>
                      </Paper>
                    </Grid>
                  ))}
                </Grid>
              ) : (
                <Typography variant="body2" color="text.secondary">No certificates uploaded.</Typography>
              )}
            </Box>

            <Box>
              <Typography variant="h6" fontWeight="bold" gutterBottom>Projects</Typography>
              {student.projects && student.projects.length > 0 ? (
                <Stack spacing={2}>
                  {student.projects.map((proj: any, idx: number) => (
                    <Paper key={idx} variant="outlined" sx={{ p: 2 }}>
                      <Typography variant="subtitle1" fontWeight="bold">{proj.title}</Typography>
                      {proj.description && (
                         <Typography variant="body2" color="text.secondary" sx={{ my: 1 }}>
                           {proj.description}
                         </Typography>
                      )}
                      {proj.fileUrl && (
                        <Button size="small" variant="outlined" component="a" href={proj.fileUrl} target="_blank" rel="noopener noreferrer" sx={{ mt: 1 }}>
                          View Project Assets
                        </Button>
                      )}
                    </Paper>
                  ))}
                </Stack>
              ) : (
                <Typography variant="body2" color="text.secondary">No projects uploaded.</Typography>
              )}
            </Box>

          </Grid>
        </Grid>
      </Card>
    </Box>
  );
}
