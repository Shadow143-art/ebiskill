'use client';

import { Box, Card, Typography, TextField, Button, Alert, Chip, Stack, IconButton, Grid, Paper, Divider } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

const profileSchema = z.object({
  full_name: z.string().min(2, 'Full name is required'),
  bio: z.string().max(500, 'Bio must be less than 500 characters').optional(),
  education: z.string().min(2, 'Education is required'),
  department: z.string().min(2, 'Department is required'),
  year: z.string().optional(),
  phone: z.string().optional(),
  photo_url: z.string().optional().or(z.literal('')),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export default function ProfileSetupPage() {
  const [skillInput, setSkillInput] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [userRole, setUserRole] = useState<'student' | 'staff' | null>(null);
  
  // Custom states for file uploads
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [certificates, setCertificates] = useState<any[]>([]);
  const [newCertTitle, setNewCertTitle] = useState('');
  const [newCertFile, setNewCertFile] = useState<File | null>(null);

  const [projects, setProjects] = useState<any[]>([]);
  const [newProjTitle, setNewProjTitle] = useState('');
  const [newProjDesc, setNewProjDesc] = useState('');
  const [newProjFile, setNewProjFile] = useState<File | null>(null);
  
  const router = useRouter();
  const supabase = createClient();

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      full_name: '',
      bio: '',
      education: '',
      department: '',
      year: '',
      phone: '',
      photo_url: '',
    },
  });

  const photoUrlValue = watch('photo_url');

  useEffect(() => {
    async function loadExistingProfile() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single();
      if (data) {
        setUserRole(data.role);
        setValue('full_name', data.full_name || '');
        setValue('bio', data.bio || '');
        setValue('education', data.education || '');
        setValue('department', data.department || '');
        setValue('year', data.year || '');
        setValue('phone', data.phone || '');
        setValue('photo_url', data.photo_url || '');
        setSkills(data.skills || []);
        if (data.certificates) setCertificates(data.certificates);
        if (data.projects) setProjects(data.projects);
      }
    }
    loadExistingProfile();
  }, [setValue, supabase]);

  const handleAddSkill = () => {
    if (skillInput.trim() && !skills.includes(skillInput.trim())) {
      setSkills([...skills, skillInput.trim()]);
      setSkillInput('');
    }
  };

  const handleDeleteSkill = (skillToDelete: string) => {
    setSkills(skills.filter((skill) => skill !== skillToDelete));
  };

  const uploadFile = async (file: File, folder: string) => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Math.random()}.${fileExt}`;
    const filePath = `${folder}/${fileName}`;

    const { error: uploadError, data } = await supabase.storage
      .from('uploads')
      .upload(filePath, file);

    if (uploadError) {
      console.error('Upload Error:', uploadError);
      throw uploadError;
    }

    const { data: publicData } = supabase.storage.from('uploads').getPublicUrl(filePath);
    return publicData.publicUrl;
  };

  const addCertificate = () => {
    if (!newCertTitle || !newCertFile) return;
    setCertificates([...certificates, { title: newCertTitle, file: newCertFile }]);
    setNewCertTitle('');
    setNewCertFile(null);
  };

  const removeCertificate = (index: number) => {
    setCertificates(certificates.filter((_, i) => i !== index));
  };

  const addProject = () => {
    if (!newProjTitle || !newProjFile) return;
    setProjects([...projects, { title: newProjTitle, description: newProjDesc, file: newProjFile }]);
    setNewProjTitle('');
    setNewProjDesc('');
    setNewProjFile(null);
  };

  const removeProject = (index: number) => {
    setProjects(projects.filter((_, i) => i !== index));
  };

  const onSubmit = async (data: ProfileFormValues) => {
    setLoading(true);
    setError(null);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('No user found');

      let currentPhotoUrl = data.photo_url;
      if (photoFile) {
        currentPhotoUrl = await uploadFile(photoFile, `profiles/${user.id}`);
      }

      // Process certificates
      const processedCerts = await Promise.all(certificates.map(async (cert) => {
        if (cert.file && cert.file instanceof File) {
          const url = await uploadFile(cert.file, `certificates/${user.id}`);
          return { title: cert.title, fileUrl: url };
        }
        return cert;
      }));

      // Process projects
      const processedProjects = await Promise.all(projects.map(async (proj) => {
        if (proj.file && proj.file instanceof File) {
          const url = await uploadFile(proj.file, `projects/${user.id}`);
          return { title: proj.title, description: proj.description, fileUrl: url };
        }
        return proj;
      }));

      const { error: updateError } = await supabase.from('profiles').update({
        full_name: data.full_name,
        bio: data.bio,
        education: data.education,
        department: data.department,
        year: data.year,
        phone: data.phone,
        photo_url: currentPhotoUrl,
        skills,
        certificates: processedCerts,
        projects: processedProjects,
        is_profile_completed: true,
        updated_at: new Date().toISOString(),
      }).eq('id', user.id);

      if (updateError) throw updateError;
      
      // Redirect based on role
      if (userRole === 'staff') {
        router.push('/staff');
      } else {
        router.push('/student');
      }
      router.refresh();

    } catch (err: any) {
      setError(err.message || 'An error occurred while saving your profile.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 800, mx: 'auto', mt: 4, mb: 8 }}>
      <Card sx={{ p: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom fontWeight="bold" color="primary">
          Complete Your Profile
        </Typography>
        <Typography variant="body1" color="text.secondary" paragraph>
          Let people know who you are and what you do. Add your projects and certificates!
        </Typography>

        {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

        <form onSubmit={handleSubmit(onSubmit)}>
          <Stack spacing={3}>
            {/* Base Profile Details */}
            <Controller
              name="full_name"
              control={control}
              render={({ field }) => (
                <TextField {...field} label="Full Name" fullWidth error={!!errors.full_name} helperText={errors.full_name?.message} />
              )}
            />

            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                <Box sx={{ flexGrow: 1 }}>
                  <Typography variant="subtitle2" gutterBottom>Profile Picture</Typography>
                  <Button variant="outlined" component="label" startIcon={<CloudUploadIcon />}>
                    Upload Photo
                    <input type="file" hidden accept="image/*" onChange={(e) => { if (e.target.files?.[0]) setPhotoFile(e.target.files[0]) }} />
                  </Button>
                  <Typography variant="caption" sx={{ ml: 2, color: 'text.secondary' }}>
                      {photoFile ? photoFile.name : (photoUrlValue ? 'Using existing URL' : 'No file selected')}
                  </Typography>
                </Box>
            </Box>

            <Controller
              name="bio"
              control={control}
              render={({ field }) => (
                <TextField {...field} label="Bio / Headline" fullWidth multiline rows={3} error={!!errors.bio} helperText={errors.bio?.message || "Brief description about yourself"} />
              )}
            />

            <Box sx={{ display: 'flex', gap: 2, flexWrap: { xs: 'wrap', sm: 'nowrap' } }}>
              <Controller
                name="education"
                control={control}
                render={({ field }) => (
                  <TextField {...field} label="School / University" fullWidth error={!!errors.education} helperText={errors.education?.message} />
                )}
              />
              <Controller
                name="department"
                control={control}
                render={({ field }) => (
                  <TextField {...field} label="Department / Course" fullWidth error={!!errors.department} helperText={errors.department?.message} />
                )}
              />
            </Box>

            <Box sx={{ display: 'flex', gap: 2, flexWrap: { xs: 'wrap', sm: 'nowrap' } }}>
              {userRole === 'student' && (
                <Controller
                  name="year"
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} label="Year of Study" fullWidth placeholder="e.g. 1st Year, Senior" />
                  )}
                />
              )}
              <Controller
                name="phone"
                control={control}
                render={({ field }) => (
                  <TextField {...field} label="Phone Number" fullWidth placeholder="e.g. +1 555-555-5555" />
                )}
              />
            </Box>

            {/* Skills */}
            <Box>
              <Typography variant="subtitle2" gutterBottom>Skills</Typography>
              <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                <TextField size="small" label="Add a skill" value={skillInput} onChange={(e) => setSkillInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddSkill(); } }} />
                <Button variant="outlined" onClick={handleAddSkill}>Add</Button>
              </Box>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {skills.map((skill) => (
                  <Chip key={skill} label={skill} onDelete={() => handleDeleteSkill(skill)} color="primary" variant="outlined" />
                ))}
              </Box>
            </Box>

            <Divider />

            {/* Certificates Section */}
            <Box>
              <Typography variant="h6" color="primary" gutterBottom>Certificates</Typography>
              
              <Box sx={{ mb: 2 }}>
                {certificates.map((cert, index) => (
                  <Paper key={index} sx={{ p: 2, mb: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Box>
                        <Typography fontWeight="bold">{cert.title}</Typography>
                        <Typography variant="caption" color="text.secondary">
                          {cert.fileUrl ? 'Existing File' : (cert.file?.name || 'New File')}
                        </Typography>
                    </Box>
                    <IconButton color="error" onClick={() => removeCertificate(index)}><DeleteIcon /></IconButton>
                  </Paper>
                ))}
              </Box>

              <Grid container spacing={2} alignItems="center">
                <Grid size={{ xs: 12, sm: 5 }}>
                  <TextField size="small" fullWidth label="Certificate Title" value={newCertTitle} onChange={(e) => setNewCertTitle(e.target.value)} />
                </Grid>
                <Grid size={{ xs: 12, sm: 5 }}>
                  <Button variant="outlined" component="label" fullWidth>
                    {newCertFile ? newCertFile.name : 'Choose File'}
                    <input type="file" hidden accept="*/*" onChange={(e) => setNewCertFile(e.target.files?.[0] || null)} />
                  </Button>
                </Grid>
                <Grid size={{ xs: 12, sm: 2 }}>
                  <Button variant="contained" fullWidth onClick={addCertificate} disabled={!newCertFile || !newCertTitle}>Add</Button>
                </Grid>
              </Grid>
            </Box>

            <Divider />

            {/* Projects Section */}
            <Box>
              <Typography variant="h6" color="primary" gutterBottom>Projects</Typography>
              
              <Box sx={{ mb: 2 }}>
                {projects.map((proj, index) => (
                  <Paper key={index} sx={{ p: 2, mb: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Box>
                        <Typography fontWeight="bold">{proj.title}</Typography>
                        <Typography variant="caption" color="text.secondary">{proj.description}</Typography>
                        <br/>
                        <Typography variant="caption" color="primary">
                          {proj.fileUrl ? 'Existing File' : (proj.file?.name || 'New Document')}
                        </Typography>
                    </Box>
                    <IconButton color="error" onClick={() => removeProject(index)}><DeleteIcon /></IconButton>
                  </Paper>
                ))}
              </Box>

              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField size="small" fullWidth label="Project Title" value={newProjTitle} onChange={(e) => setNewProjTitle(e.target.value)} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField size="small" fullWidth label="Short Description" value={newProjDesc} onChange={(e) => setNewProjDesc(e.target.value)} />
                </Grid>
                <Grid size={{ xs: 12, sm: 9 }}>
                  <Button variant="outlined" component="label" fullWidth>
                    {newProjFile ? newProjFile.name : 'Upload Project File / Screenshot'}
                    <input type="file" hidden accept="*/*" onChange={(e) => setNewProjFile(e.target.files?.[0] || null)} />
                  </Button>
                </Grid>
                <Grid size={{ xs: 12, sm: 3 }}>
                  <Button variant="contained" fullWidth onClick={addProject} sx={{ height: '100%' }} disabled={!newProjFile || !newProjTitle}>Add</Button>
                </Grid>
              </Grid>
            </Box>

            <Button type="submit" variant="contained" size="large" disabled={loading} sx={{ mt: 4, py: 1.5, fontSize: '1.1rem' }}>
              {loading ? 'Saving...' : 'Save Complete Profile'}
            </Button>
          </Stack>
        </form>
      </Card>
    </Box>
  );
}
