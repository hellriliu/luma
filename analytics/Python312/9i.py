k=0
s=0
for i in open('9_18116.csv'):
    k+=1
    s1=[int(x) for x in i if x%2==0]
    s2=[int(x) for x in i if x%2]
    if (len(s1)==3) and (s1[0]==s1[1]==s[2]) and (s2[0]!=s2[1]!=s2[2]):
        if (sum(s1))**2>(sum(s2))**2:
            s+=k
print(s)
