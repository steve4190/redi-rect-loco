import { useState, useEffect, createContext, useContext, ReactNode } from 'react';
import { Config, defaultConfig, validateConfig } from '../config/config';
import { createClient } from '@supabase/supabase-js';

interface ConfigContextType {
  config: Config;
  updateConfig: (newConfig: Partial<Config>) => void;
  resetConfig: () => void;
}

const ConfigContext = createContext<ConfigContextType | undefined>(undefined);

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

export const ConfigProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [config, setConfig] = useState<Config>(defaultConfig);

  useEffect(() => {
    const loadConfig = async () => {
      try {
        const domain = window.location.hostname;
        let { data: { user } } = await supabase.auth.getUser();

        if (!user) {
          const { data, error } = await supabase.auth.signInAnonymously();
          if (error || !data.user) {
            throw new Error('Failed to create anonymous user');
          }
          user = data.user;
        }

        const { data, error } = await supabase
          .from('configurations')
          .select('config')
          .eq('domain', domain)
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        if (error) {
          if (error.code === 'PGRST116') {
            // No configuration found, create one
            const { error: insertError } = await supabase
              .from('configurations')
              .insert({
                user_id: user.id,
                domain,
                config: defaultConfig,
              });

            if (insertError) throw insertError;
            setConfig(defaultConfig);
          } else {
            throw error;
          }
        } else if (data) {
          const validatedConfig = validateConfig(data.config);
          setConfig(current => ({ ...current, ...validatedConfig }));
        }
      } catch (e) {
        console.error('Failed to load configuration:', e);
      }
    };

    loadConfig();
  }, []);

  const updateConfig = async (newConfig: Partial<Config>) => {
    try {
      const domain = window.location.hostname;
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) throw new Error('User not authenticated');

      const validatedConfig = validateConfig(newConfig);
      const updatedConfig = { ...config, ...validatedConfig };

      const { error } = await supabase
        .from('configurations')
        .update({ config: updatedConfig })
        .eq('domain', domain)
        .eq('user_id', user.id);

      if (error) throw error;

      setConfig(updatedConfig);
    } catch (e) {
      console.error('Failed to save configuration:', e);
    }
  };

  const resetConfig = async () => {
    try {
      const domain = window.location.hostname;
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) throw new Error('User not authenticated');

      const { error } = await supabase
        .from('configurations')
        .update({ config: defaultConfig })
        .eq('domain', domain)
        .eq('user_id', user.id);

      if (error) throw error;

      setConfig(defaultConfig);
    } catch (e) {
      console.error('Failed to reset configuration:', e);
    }
  };

  return (
    <ConfigContext.Provider value={{ config, updateConfig, resetConfig }}>
      {children}
    </ConfigContext.Provider>
  );
};

export const useConfig = (): ConfigContextType => {
  const context = useContext(ConfigContext);
  if (!context) {
    throw new Error('useConfig must be used within a ConfigProvider');
  }
  return context;
};