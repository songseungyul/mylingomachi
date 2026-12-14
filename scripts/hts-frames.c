/* Offline build helper. Link with the HTS engine used by pyopenjtalk. */
#include <stdio.h>
#include <stdlib.h>
#include "HTS_engine.h"

int main(int argc, char **argv) {
    HTS_Engine engine;
    if (argc != 2) return 1;
    HTS_Engine_initialize(&engine);
    if (!HTS_Engine_load(&engine, argv+1, 1)) return 2;
    HTS_Engine_set_speed(&engine, 1.07);
    const size_t states=HTS_Engine_get_nstate(&engine);
    const double frame=1000.*HTS_Engine_get_fperiod(&engine)/HTS_Engine_get_sampling_frequency(&engine);
    int count;
    while (scanf("%d", &count)==1 && count>0 && count<1024) {
        char **labels=calloc(count,sizeof(char*));
        for(int i=0;i<count;i++){
            labels[i]=malloc(1024);
            if(scanf("%1023s",labels[i])!=1) return 3;
        }
        if(!HTS_Engine_generate_state_sequence_from_strings(&engine,labels,count)) return 4;
        size_t total=0;
        for(int i=0;i<count;i++){
            printf("%.0f ",total*frame);
            for(size_t j=0;j<states;j++) total+=HTS_Engine_get_state_duration(&engine,i*states+j);
            free(labels[i]);
        }
        printf("%.0f\n",total*frame);
        fflush(stdout);
        free(labels);
        HTS_Engine_refresh(&engine);
    }
    HTS_Engine_clear(&engine);
    return 0;
}
